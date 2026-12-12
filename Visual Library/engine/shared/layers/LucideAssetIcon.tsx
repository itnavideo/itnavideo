import { resolveVectorIcon } from '../icons/VectorIconRegistry';

type LucideAssetIconProps = {
  name?: string;
  title?: string;
};

export function LucideAssetIcon({ name, title }: LucideAssetIconProps) {
  const { Icon } = resolveVectorIcon(name, title);

  return (
    <div className="asset-shot-lucide" aria-label={title || name || 'Icon'}>
      <Icon size={132} strokeWidth={2.4} />
    </div>
  );
}
