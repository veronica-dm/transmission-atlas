// Preserve normal browser wrapping except between a short word and its complement.
export function headingText(text) {
  return text.replace(
    /(?<![\p{L}\p{N}-])(без|в|во|для|до|за|из|к|ко|между|на|над|о|об|от|перед|по|под|при|про|с|со|у|через|из-за|из-под|безо|подо|обо|ото|передо|около|вокруг|после|кроме|вместо|среди|ради|сквозь|либо|или|и|а|но|да|что|чтобы|если|хотя|как)\s+(?=\S)/giu,
    "$1\u00a0",
  );
}
