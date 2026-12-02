import { usePhotoStore } from '../../state/photoStore';
import { useScene } from '../../state/sceneStore';
import { CharmIcon } from '../CharmIcon';

const METAL: Record<string, string> = {
  silver: '#D6DADF',
  gold: '#E2BC6C',
  rose: '#E7A895',
  gunmetal: '#6A6D74',
};

/** Pure-CSS keychain used when WebGL is unavailable. Keeps the visitor's photo. */
export function CssKeychain({ size = 'md', flipped = false, className = '' }: { size?: 'sm' | 'md' | 'lg' | 'xl'; flipped?: boolean; className?: string }) {
  const preview = usePhotoStore((s) => s.previewUrl);
  const charm = useScene((s) => s.charm);
  const finish = useScene((s) => s.finish);
  return (
    <div className={`csskey csskey--${size} ${flipped ? 'is-flipped' : ''} ${className}`} style={{ ['--metal' as string]: METAL[finish] }} aria-hidden="true">
      <span className="csskey__ring" />
      <span className="csskey__chain" />
      <span className="csskey__charm">
        <CharmIcon type={charm} size={40} />
      </span>
      <div className="csskey__body">
        <div className="csskey__face csskey__face--front">
          {preview && <img src={preview} alt="" />}
          <span className="csskey__gloss" />
        </div>
        <div className="csskey__face csskey__face--back">
          <span className="csskey__gloss" />
        </div>
      </div>
    </div>
  );
}
