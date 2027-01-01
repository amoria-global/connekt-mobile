import { View } from 'react-native';
import { Image } from 'expo-image';
import { T, useLook } from '../kit';

/** The face of somebody, or the first letter of the name. */
export default function Face({ name, src, size = 54 }: { name: string; src?: string; size?: number }) {
  const l = useLook();
  return <View accessible={false} style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: l.hollow }}><T b c={l.navy} style={{ fontSize: size * 0.42, lineHeight: size * 0.52 }}>{(name.trim()[0] ?? '?').toUpperCase()}</T>{!!src && <Image source={{ uri: src }} style={{ position: 'absolute', width: size, height: size }} contentFit="cover" transition={150} />}</View>;
}
