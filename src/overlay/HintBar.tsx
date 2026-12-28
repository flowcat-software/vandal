import { useTranslation } from "../shared/i18n";
import styles from "./OverlayApp.module.css";

interface Props {
  /** The color picker's eyedropper (PLAN 3U): click a pixel. */
  pickColor: boolean;
  /** The color picker (PLAN 3Y): the pick goes to the clipboard. */
  pickCopies: boolean;
  /** The markup's eyedropper (PLAN 3Y.3): a right-click picks the second color. */
  pickTwo: boolean;
  /** Window mode (PLAN 3H): click a window. */
  picking: boolean;
  hasSelection: boolean;
  /** Quick edit: the selection has a toolbar and Enter means Done. */
  quick: boolean;
  /** Move out of the way when the selection is near the top. */
  atBottom: boolean;
  /** More than one monitor: otherwise A (all screens) is just F. */
  screens: number;
}

export function HintBar({
  pickColor,
  pickCopies,
  pickTwo,
  picking,
  hasSelection,
  quick,
  atBottom,
  screens,
}: Props) {
  const t = useTranslation();
  return (
    <div className={`${styles.hint} ${atBottom ? styles.hintBottom : ""}`}>
      {pickColor && pickTwo ? (
        <>
          <Hint keys={[t("overlay.click")]} label={t("overlay.firstColor")} />
          <Hint keys={[t("overlay.rightClick")]} label={t("overlay.secondColor")} />
          <Hint keys={["←↑↓→"]} label={t("overlay.nudge")} />
          <Hint keys={["Enter"]} label={t("overlay.first")} />
          <Hint keys={["Shift", "Enter"]} label={t("overlay.second")} />
          <Hint keys={["Esc"]} label={t("overlay.cancel")} />
        </>
      ) : pickColor ? (
        <>
          <Hint
            keys={[t("overlay.click")]}
            label={pickCopies ? t("overlay.copyColor") : t("overlay.pickColor")}
          />
          <Hint keys={["←↑↓→"]} label={t("overlay.nudge")} />
          <Hint keys={["Enter"]} label={pickCopies ? t("overlay.copy") : t("overlay.pick")} />
          <Hint keys={["Esc"]} label={t("overlay.cancel")} />
        </>
      ) : picking ? (
        <>
          <Hint keys={[t("overlay.click")]} label={t("overlay.captureWindow")} />
          <Hint keys={["W"]} label={t("overlay.selectArea")} />
          <Hint keys={["F"]} label={t("overlay.thisScreen")} />
          {screens > 1 && <Hint keys={["A"]} label={t("overlay.allScreens")} />}
          <Hint keys={["Esc"]} label={t("overlay.back")} />
        </>
      ) : hasSelection && quick ? (
        <>
          <Hint keys={["Enter"]} label={t("overlay.done")} />
          <Hint keys={["Ctrl", "C"]} label={t("overlay.copy")} />
          <Hint keys={["Ctrl", "S"]} label={t("overlay.save")} />
          <Hint keys={["Ctrl", "E"]} label={t("overlay.editor")} />
          <Hint keys={["Ctrl", ","]} label={t("overlay.settings")} />
          <Hint keys={[t("overlay.drag")]} label={t("overlay.adjust")} />
          <Hint keys={["Esc"]} label={t("overlay.leave")} />
        </>
      ) : hasSelection ? (
        <>
          <Hint keys={["Enter"]} label={t("overlay.capture")} />
          <Hint keys={[t("overlay.drag")]} label={t("overlay.adjust")} />
          <Hint keys={["Shift"]} label={t("overlay.keepShape")} />
          <Hint keys={["←↑↓→"]} label={t("overlay.nudge")} />
          <Hint keys={["Ctrl", "←↑↓→"]} label={t("overlay.resize")} />
          <Hint keys={["Esc"]} label={t("overlay.cancel")} />
        </>
      ) : (
        <>
          <Hint keys={[t("overlay.drag")]} label={t("overlay.selectArea")} />
          <Hint keys={["Shift"]} label={t("overlay.square")} />
          <Hint keys={["W"]} label={t("overlay.window")} />
          <Hint keys={["F"]} label={t("overlay.thisScreen")} />
          {screens > 1 && <Hint keys={["A"]} label={t("overlay.allScreens")} />}
          <Hint keys={["Esc"]} label={t("overlay.cancel")} />
        </>
      )}
    </div>
  );
}

function Hint({ keys, label }: { keys: string[]; label: string }) {
  return (
    <span className={styles.hintItem}>
      {keys.map((k) => (
        <kbd key={k}>{k}</kbd>
      ))}
      {label}
    </span>
  );
}
