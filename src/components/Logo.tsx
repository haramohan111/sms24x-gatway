import React from 'react';
import Svg, { Defs, LinearGradient, Stop, Rect, Path, Circle } from 'react-native-svg';

export default function Logo({ size = 64 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Defs>
        <LinearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#5B7CFF" />
          <Stop offset="1" stopColor="#22D3EE" />
        </LinearGradient>
      </Defs>
      <Rect width="64" height="64" rx="16" fill="url(#g)" />
      <Path d="M17 19h30a4 4 0 0 1 4 4v15a4 4 0 0 1-4 4H31l-8 7v-7h-6a4 4 0 0 1-4-4V23a4 4 0 0 1 4-4z" fill="#fff" />
      <Circle cx="25" cy="30.5" r="2.4" fill="#5B7CFF" />
      <Circle cx="33" cy="30.5" r="2.4" fill="#5B7CFF" />
      <Circle cx="41" cy="30.5" r="2.4" fill="#5B7CFF" />
    </Svg>
  );
}
