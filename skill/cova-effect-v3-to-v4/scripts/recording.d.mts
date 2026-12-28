export declare const openRecording: (file: string, options?: { readonly mask?: ReadonlyArray<string> }) => {
  readonly add: (name: string, value: unknown) => void
  readonly close: () => void
}
