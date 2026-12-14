
// ─── Community Groups (gist #9fdd3f8c495098ffa0beceece373d382) ───
interface CommunityGroup {
    icon_url: string;
    tags: string[];
    group_name?: string;
    owner?: string;
    member_count: number;
    description?: string;
    links?: string[];
    vrchat_link?: string;
}

interface CommunityGroupsResponse {
    community_groups: CommunityGroup[];
}

// ─── Fish Status ───
type FishStatus = 'FISH_VERIFIED' | 'FISH_CERTIFIED' | 'FISH' | 'SYSTEM' | 'FISH_KNOWN';

// ─── Animation state (exposed on window) ───
interface FishAnimationAPI {
    readonly isAnimating: boolean;
    readonly fishCount: number;
    stop(): void;
}

// ─── Spin config for wheel countdown ───
interface WheelSpinConfig {
    day: number;
    hour: number;
    minute: number;
}

// ─── Augment window global ───
interface Window {
    __fishAnimation: FishAnimationAPI;
    timerElementsChecked: boolean;
    timerElementsMissing: boolean | string[];
    wheelSpinConfig?: WheelSpinConfig;
}
