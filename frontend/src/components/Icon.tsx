import React from 'react';
import { View } from 'react-native';
import { colors } from '../theme';
export type IconName='home'|'plants'|'scan'|'history'|'more'|'plus'|'arrow'|'analysis'|'trash';
// Original geometric marks, drawn with React Native primitives. No font or asset dependency.
export function Icon({ name,color=colors.green,size=24,variant='default' }: { name: IconName; color?: string; size?: number; variant?: 'default'|'dashboard'; }) {
  if(variant==='dashboard') return <DashboardIcon name={name} color={color} size={size} />;
  const line={ position: 'absolute' as const,backgroundColor: color,borderRadius: 2 };
  return <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: size,height: size }}>
    {name==='plants'&&<>
      <View style={{ position: 'absolute',width: size*.48,height: size*.65,left: size*.4,top: 1,borderWidth: 2,borderColor: color,borderTopLeftRadius: size,borderBottomRightRadius: size,transform: [{ rotate: '15deg' }] }} />
      <View style={[line,{ width: 2,height: size*.7,left: size*.45,top: size*.3,transform: [{ rotate: '28deg' }] }]} />
      <View style={{ position: 'absolute',width: size*.4,height: size*.3,left: 0,top: size*.4,borderWidth: 2,borderColor: color,borderTopRightRadius: size,borderBottomLeftRadius: size }} />
    </>}
    {name==='home'&&<>
      <View style={{ position: 'absolute',width: size*.55,height: size*.55,borderLeftWidth: 2,borderTopWidth: 2,borderColor: color,left: size*.22,top: size*.12,transform: [{ rotate: '45deg' }] }} />
      <View style={{ position: 'absolute',width: size*.65,height: size*.52,borderWidth: 2,borderTopWidth: 0,borderColor: color,left: size*.18,bottom: 1,borderRadius: 2 }} />
    </>}
    {name==='scan'&&<>
      <View style={{ position: 'absolute',left: 1,right: 1,top: 4,bottom: 2,borderWidth: 2,borderColor: color,borderRadius: 5 }} />
      <View style={{ position: 'absolute',left: size*.34,top: size*.38,width: size*.33,height: size*.33,borderWidth: 2,borderColor: color,borderRadius: size }} />
      <View style={[line,{ width: size*.35,height: 3,left: size*.33,top: 1 }]} />
    </>}
    {name==='history'&&<>
      <View style={{ position: 'absolute',inset: 1,borderWidth: 2,borderColor: color,borderRadius: size }} />
      <View style={[line,{ width: 2,height: size*.35,top: size*.2,left: size*.48 }]} />
      <View style={[line,{ height: 2,width: size*.25,top: size*.5,left: size*.48 }]} />
    </>}
    {name==='more'&&[0,1,2].map(i => <View key={i} style={[line,{ width: 4,height: 4,top: size/2-2,left: i*(size-4)/2 }]} />)}
    {name==='plus'&&<>
      <View style={[line,{ width: 2,height: size*.7,left: size/2-1,top: size*.15 }]} />
      <View style={[line,{ height: 2,width: size*.7,top: size/2-1,left: size*.15 }]} />
    </>}
    {name==='arrow'&&<View style={{ position: 'absolute',width: size*.4,height: size*.4,borderTopWidth: 2,borderRightWidth: 2,borderColor: color,transform: [{ rotate: '45deg' }],top: size*.3,left: size*.2 }} />}
    {name==='trash'&&<>
      <View style={[line,{ width: size*.62,height: 2,left: size*.19,top: size*.25 }]} />
      <View style={[line,{ width: size*.28,height: 2,left: size*.36,top: size*.12 }]} />
      <View style={{ position: 'absolute',width: size*.48,height: size*.53,left: size*.26,top: size*.35,borderWidth: 1.7,borderColor: color,borderTopWidth: 0,borderBottomLeftRadius: 3,borderBottomRightRadius: 3 }} />
      <View style={[line,{ width: 1.5,height: size*.27,left: size*.43,top: size*.48 }]} />
      <View style={[line,{ width: 1.5,height: size*.27,left: size*.57,top: size*.48 }]} />
    </>}
  </View>;
}

function DashboardIcon({ name,color,size }: { name: IconName; color: string; size: number; }) {
  const weight=Math.max(1.5,size*.078);
  const line=(x1: number,y1: number,x2: number,y2: number) => {
    const length=Math.hypot(x2-x1,y2-y1);
    return { position: 'absolute' as const,width: length,height: weight,left: (x1+x2-length)/2,top: (y1+y2-weight)/2,backgroundColor: color,borderRadius: weight/2,transform: [{ rotate: `${Math.atan2(y2-y1,x2-x1)}rad` }] };
  };
  const circle=(left: number,top: number,diameter: number,filled=false) => ({ position: 'absolute' as const,left,top,width: diameter,height: diameter,borderRadius: diameter/2,borderWidth: filled?0:weight,borderColor: color,backgroundColor: filled?color:'transparent' });
  const k=size/24;
  const p=(n: number) => n*k;
  const mark=(a: number,b: number,c: number,d: number) => <View key={`${a}-${b}-${c}-${d}`} style={line(p(a),p(b),p(c),p(d))} />;
  return <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: size,height: size }}>
    {name==='home'&&<>
      {mark(3.5,11,12,3.5)}{mark(12,3.5,20.5,11)}
      {mark(5.5,10,5.5,20)}{mark(18.5,10,18.5,20)}{mark(5.5,20,18.5,20)}
      {mark(10,20,10,14.5)}{mark(10,14.5,14,14.5)}{mark(14,14.5,14,20)}
    </>}
    {name==='plants'&&<>
      <View style={{ position: 'absolute',width: p(12),height: p(17),left: p(7),top: p(1.5),borderWidth: weight,borderColor: color,borderTopLeftRadius: p(12),borderBottomRightRadius: p(12),transform: [{ rotate: '25deg' }] }} />
      {mark(5.5,21,18.5,4.5)}{mark(9,16,7,11)}{mark(13,12,17,11)}
    </>}
    {name==='scan'&&<>
      {mark(8,3.5,4,3.5)}{mark(4,3.5,4,8)}{mark(16,3.5,20,3.5)}{mark(20,3.5,20,8)}
      {mark(4,16,4,20.5)}{mark(4,20.5,8,20.5)}{mark(16,20.5,20,20.5)}{mark(20,16,20,20.5)}
      <View style={circle(p(9.1),p(9.1),p(5.8))} />
    </>}
    {name==='history'&&<>
      <View style={{ position: 'absolute',left: p(2.5),top: p(2.5),width: p(19),height: p(19),borderWidth: weight,borderColor: color,borderRadius: p(9.5) }} />
      {mark(12,6.5,12,12)}{mark(12,12,16,14.5)}
    </>}
    {name==='analysis'&&<>
      {mark(12,12,6,6)}{mark(12,12,18,6)}{mark(12,12,6,18)}{mark(12,12,18,18)}
      <View style={circle(p(9.5),p(9.5),p(5))} />
      <View style={circle(p(3.5),p(3.5),p(5))} />
      <View style={circle(p(15.5),p(3.5),p(5))} />
      <View style={circle(p(3.5),p(15.5),p(5))} />
      <View style={circle(p(15.5),p(15.5),p(5))} />
    </>}
    {name==='more'&&[0,1,2].map(i => <View key={i} style={circle(p(4+i*8),p(10),p(4),true)} />)}
    {name==='plus'&&<>{mark(12,4,12,20)}{mark(4,12,20,12)}</>}
    {name==='arrow'&&<>{mark(5,12,19,12)}{mark(13,6,19,12)}{mark(19,12,13,18)}</>}
  </View>;
}
