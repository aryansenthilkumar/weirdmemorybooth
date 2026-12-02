/**
 * No-WebGL fallback for the opening + hero. Same story beats (print → keychain
 * → five copies → orbit) using CSS only, with the visitor's photograph.
 */
import { useIntro } from '../../state/introStore';
import { usePhotoStore } from '../../state/photoStore';
import { isBooth } from '../../state/introMachine';
import { CssKeychain } from './CssKeychain';

const LABELS = ['On your bag', 'On your keys', 'On your tote', 'In class', 'Just for you'];

export function CssStage() {
  const state = useIntro((s) => s.state);
  const preview = usePhotoStore((s) => s.previewUrl);
  if (isBooth(state) || state === 'initializing') return null;
  const phase =
    state === 'printing' ? 'print' : state === 'assembly' ? 'assemble' : state === 'duplication' || state === 'attachment' ? 'copies' : 'orbit';
  return (
    <div className={`cssstage cssstage--${phase}`} aria-hidden="true" data-testid="css-stage">
      <div className="cssstage__printer">
        <div className="cssstage__cam">
          <span className="cssstage__lens" />
          <span className="cssstage__flash" />
        </div>
        {preview && <img className="cssstage__print" src={preview} alt="" />}
      </div>
      <div className="cssstage__ring">
        {LABELS.map((l, i) => (
          <div key={l} className="cssstage__slot" style={{ ['--i' as string]: i }}>
            <CssKeychain size="sm" />
            <span className="cssstage__label">{l}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
