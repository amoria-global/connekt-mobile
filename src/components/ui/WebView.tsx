import type { ComponentType, Ref } from 'react';
import { WebView as NativeWebView, type WebViewProps } from 'react-native-webview';

/**
 * react-native-webview 14 still declares its WebView as a class. Under the React 19.3 types the class's props collapse to
 * `never` as soon as a `ref` is passed, so every prop on the element fails to type check. At run time nothing changed:
 * this is the same component, typed as an ordinary component that takes a `ref` to the WebView instance.
 */
export type WebViewHandle = NativeWebView;
export const WebView = NativeWebView as unknown as ComponentType<WebViewProps & { ref?: Ref<WebViewHandle> }>;
export type { WebViewMessageEvent } from 'react-native-webview';
