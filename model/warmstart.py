"""Controlled warm-start training entry point.
Explicitly distinguishes warm-start fine-tuning from exact cryptographic resume.
"""
import argparse
import copy
from dataclasses import replace
import json
import math
import os
import time
from pathlib import Path
from hashlib import file_digest

import torch
from .agrisense_model.architecture import HybridCNNTransformer
from .agrisense_model.config import Config, load_config
from .agrisense_model.checkpoints import load_checkpoint, save_checkpoint, class_mapping_digest
from .agrisense_model.data import load_manifest, manifest_digest
from .agrisense_model.engine import loader, run_epoch, seed_everything
from .agrisense_model.training import (
    runtime_info, select_device, write_json, SEED_POLICY,
    build_optimizer, output_paths, validate_outputs
)


def warmstart(config: Config, source_checkpoint: str, device_name: str = 'cuda', dry_run: bool = False):
    source_path = Path(source_checkpoint).expanduser().resolve()
    if not source_path.is_file():
        raise FileNotFoundError(f'Source checkpoint not found: {source_path}')

    with source_path.open('rb') as f:
        source_sha256 = file_digest(f, 'sha256').hexdigest()

    # Load source checkpoint weights only
    source_model, source_config, source_payload = load_checkpoint(source_path)

    # Verify class mapping and architecture
    if list(source_config.class_names) != list(config.class_names):
        raise ValueError('Class mapping mismatch between source checkpoint and warmstart configuration.')
    if source_config.crop_name != config.crop_name:
        raise ValueError('Crop name mismatch.')

    paths = validate_outputs(config)
    device = select_device(device_name)
    manifest = load_manifest(config)
    digest = manifest_digest(manifest)
    runtime = runtime_info(device)

    # Seed base
    seed_everything(config.seed)

    summary = dict(
        experiment_type='controlled_warm_start',
        note='Initialized with epoch-5 model weights; fresh optimizer state and updated dataset manifest.',
        source_checkpoint=dict(
            path=str(source_path),
            sha256=source_sha256,
            completed_epochs=source_payload.get('completed_epochs'),
            validation_loss=source_payload.get('validation_loss'),
            optimizer_steps=source_payload.get('optimizer_steps'),
            original_manifest_digest=source_payload.get('manifest_digest')
        ),
        active_manifest=dict(
            path=str(config.path('manifest_path')),
            digest=digest,
            split_counts={s: len(rows) for s, rows in manifest['splits'].items()},
            accounted_exclusions=len(manifest.get('missing_accounted_ledger', [])),
            missing_accounted_ledger=manifest.get('missing_accounted_ledger', [])
        ),
        hyperparameters=dict(
            learning_rate=config.learning_rate,
            weight_decay=config.weight_decay,
            optimizer=config.optimizer,
            batch_size=config.batch_size,
            warmstart_epochs=config.epochs,
            seed=config.seed,
            seed_policy=SEED_POLICY
        ),
        outputs={k: str(p) for k, p in paths.items()},
        runtime=runtime,
        dry_run=dry_run
    )

    print(json.dumps(summary, indent=2), flush=True)

    if dry_run:
        print('\nWarm-start preflight passed cleanly. No batches, weights, or files created.', flush=True)
        return summary

    # Initialize model with warm weights
    model = HybridCNNTransformer(config)
    model.load_state_dict(source_model.state_dict(), strict=True)
    model.to(device)

    # Fresh optimizer (zero prior momentum buffers)
    optimizer = build_optimizer(model, config)

    # Record initial run metadata
    paths['run'].parent.mkdir(parents=True, exist_ok=True)
    with paths['run'].open('x') as output:
        json.dump(dict(**summary, config=config.to_dict()), output, indent=2)
        output.write('\n')

    best_loss = float('inf')
    best_model = None
    best_epoch = 0
    best_steps = 0
    history = []
    steps = 0

    for epoch in range(1, config.epochs + 1):
        started = time.perf_counter()
        epoch_seed = (config.seed + epoch - 1) % 2**32
        seed_everything(epoch_seed)

        training = run_epoch(model, loader(config, manifest, 'train', seed=epoch_seed), device, optimizer)
        validation = run_epoch(model, loader(config, manifest, 'val', seed=epoch_seed), device)
        steps += training['optimizer_steps']

        history.append(dict(warmstart_epoch=epoch, train=training, validation=validation))

        if validation['loss'] < best_loss:
            best_loss = validation['loss']
            best_epoch = epoch
            best_steps = steps
            best_model = copy.deepcopy(model).cpu().eval()
            save_checkpoint(paths['best'], best_model, None, config, best_epoch, best_steps, best_loss, digest)

        state = dict(
            version=1,
            seed_policy=SEED_POLICY,
            runtime=runtime,
            history=history,
            best_loss=best_loss,
            best_epoch=best_epoch,
            best_steps=best_steps,
            best_state_dict=best_model.state_dict(),
            warmstart_source_sha256=source_sha256
        )
        save_checkpoint(paths['last'], model, optimizer, config, epoch, steps, validation['loss'], digest, training_state=state)
        write_json(paths['history'], history)

        print(f"Warmstart Epoch {epoch}/{config.epochs} | train_loss={training['loss']:.6f} "
              f"val_loss={validation['loss']:.6f} val_accuracy={validation['accuracy']:.6f} "
              f"steps={steps} elapsed={time.perf_counter() - started:.2f}s", flush=True)

    print(f"\nWarm-start fine-tuning finished. Best warm epoch: {best_epoch}. Best checkpoint: {paths['best']}.", flush=True)
    return history


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--config', required=True, help='Path to config JSON')
    parser.add_argument('--source-checkpoint', required=True, help='Path to source checkpoint best.pt')
    parser.add_argument('--device', default='cuda', choices=['cpu', 'cuda'])
    parser.add_argument('--epochs', type=int, help='Warm-start epochs')
    parser.add_argument('--batch-size', type=int)
    parser.add_argument('--learning-rate', type=float)
    parser.add_argument('--optimizer', choices=['adamw', 'sgd'])
    parser.add_argument('--weight-decay', type=float)
    parser.add_argument('--checkpoint', help='Target checkpoint path for best.pt')
    parser.add_argument('--dry-run', action='store_true', help='Validate setup without running training')
    args = parser.parse_args(argv)

    overrides = {key: getattr(args, key) for key in
                 ('epochs', 'batch_size', 'learning_rate', 'optimizer', 'weight_decay')
                 if getattr(args, key) is not None}
    if args.checkpoint is not None:
        overrides['checkpoint_path'] = args.checkpoint

    config = replace(load_config(args.config), **overrides)
    warmstart(config, source_checkpoint=args.source_checkpoint, device_name=args.device, dry_run=args.dry_run)


if __name__ == '__main__':
    main()
