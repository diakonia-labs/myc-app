import { cssInterop } from 'nativewind';
import Svg from 'react-native-svg';

// `text-*` classes set `currentColor`.
cssInterop(Svg, { className: { target: 'style', nativeStyleToProp: { color: true } } });

export { Svg };
