import { DEVELOPER_PROFILE, HERO_WORLD_IMAGE } from '../../data/portfolioData';

interface LoadingCurtainProps {
  visible: boolean;
}

export function LoadingCurtain({ visible }: LoadingCurtainProps) {
  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#EAE4D7]"
    >
      <div className="w-full max-w-md mx-5 bg-[#FAF8F4] border border-[#17202A]/12 rounded-2xl overflow-hidden shadow-xl">
        <div className="aspect-[16/9] w-full bg-[#DCEBF2]">
          <img
            src={HERO_WORLD_IMAGE}
            alt="Loading Dhruvan S S portfolio world"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="p-6 text-center">
          <p className="text-xs font-semibold text-[#9C5720]">Preparing the Archipelago</p>
          <h2 className="font-display text-2xl font-bold text-[#17202A] mt-1">
            {DEVELOPER_PROFILE.name}
          </h2>
          <p className="text-xs text-[#52606D] mt-1">“{DEVELOPER_PROFILE.tagline}”</p>
          <div className="mt-4 h-1.5 w-full bg-[#EAE2D3] rounded-full overflow-hidden">
            <div className="h-full w-1/2 bg-[#B5692B] rounded-full animate-loading-slide" />
          </div>
        </div>
      </div>
    </div>
  );
}
