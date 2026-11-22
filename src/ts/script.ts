/**
 * FISH COMMUNITY WEBSITE SCRIPTS
 * Main JavaScript file for the FISH community website
 *
 * === CUSTOMIZATION GUIDE ===
 * - To modify website content: Edit the data files in the 'data' folder
 * - To change theme colors: Edit the CSS variables in style.css
 * - To add new pages: Create HTML files following the existing structure
 */

document.addEventListener('DOMContentLoaded', function() {
    // All fish animation logic has been moved to swimming-fish.js

    const escapeHtml = (unsafe: unknown): string => {
        if (!unsafe || typeof unsafe !== 'string') return unsafe === 0 ? '0' : '';
        return unsafe
             .replace(/&/g, "&amp;")
             .replace(/</g, "&lt;")
             .replace(/>/g, "&gt;")
             .replace(/'/g, "&#39;")
             .replace(/"/g, "&quot;");
    };

    function getOrdinalSuffix(num: unknown): string {
        if (num === null || typeof num === 'undefined') return "";
        const n = Number(num);
        if (isNaN(n) || n < 0) return "";
       const j = n % 10, k = n % 100;
       if (j == 1 && k != 11) return "st";
       if (j == 2 && k != 12) return "nd";
       if (j == 3 && k != 13) return "rd";
       return "th";
   }

    const FAVICON_WORKER = 'https://favicon-worker.ziver64.workers.dev';

    const getDdgFaviconUrl = (resource: string): string => {
        try {
            const url = new URL(resource);
            return `https://icons.duckduckgo.com/ip2/${url.host}.ico`;
        } catch {
            return '';
        }
    };

    const setLinkIcon = (a: HTMLAnchorElement, link: string): void => {
        const img = document.createElement('img');
        img.className = 'community-link-icon-img';
        img.alt = '';
        img.loading = 'lazy';
        a.innerHTML = '';
        a.appendChild(img);

        img.src = getDdgFaviconUrl(link);

        img.onerror = () => {
            img.outerHTML = '<i class="fas fa-link"></i>';
        };

        // Silently upgrade to page-specific icon if Worker finds one
        const workerUrl = `${FAVICON_WORKER}?url=${encodeURIComponent(link)}`;
        fetch(workerUrl).then(r => {
            if (r.ok) img.src = workerUrl;
        }).catch(() => {});
    };

    const targetDate = new Date(Date.UTC(2023, 6, 20)); // July 20, 2023 UTC
   const oneDay = 24 * 60 * 60 * 1000;
   function calculateDailyVrchatDay(date: Date): number | null {
        const normalizedDate = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
        if (normalizedDate.getTime() < targetDate.getTime()) return null;
        const dayDifference = Math.floor((normalizedDate.getTime() - targetDate.getTime()) / oneDay);
        return (dayDifference >= 0) ? dayDifference : null;
   }

   // --- Image Mapping ---
    const IMAGE_MAP: Record<string, string | undefined> = {
        community_cheese_fish: "cheese_fish.png",
        community_vapor_fish: "vapor_fish.png",
        community_gamble_fish: "gamble_fish.png",
        community_rat_fish: "rat_fish.png",
        community_the_rusk_shack: "rusk_shack.png",
        community_avifair: "avifair.png",
        community_family_friendly_cult: "family_friendly_cult.png",
        community_portal_media: "portal_media.png",
        community_rose_fish: "rose_fish.png",
    };
    function getImagePath(key: string): string | null {
        const filename = IMAGE_MAP[key];
        return filename ? `images/${filename}` : null;
    }
    function generateCommunityImageKey(name: string): string | null {
        if (!name) return null;
        let key = name.toLowerCase()
                      .replace(/＜＞＜/g, 'fish')
                      .replace(/[^a-z0-9\s_]/g, '')
                      .trim()
                      .replace(/\s+/g, '_');
        return `community_${key}`;
    }

    // --- Global Data Store ---

    // --- Constants and State (Calendar/Timers) ---
    const today = new Date();
    const todayUTC = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
    let currentMonth: number = today.getUTCMonth();
    let currentYear: number = today.getUTCFullYear();
    let startDayOfWeekSetting: number = 1;
    const monthNames: string[] = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    // Weekday-specific world and instance configuration
    // This makes it easy to change which world is used for each day of the week
    // Keys are 0-6 where 0=Sunday, 1=Monday, etc.
    const WEEKDAY_WORLD_IDS: Record<number, string> = {
        0: "wrld_72b30439-62a0-4c0d-a0e6-b3eb7292d355", // Sunday - YES?
        1: "wrld_b0812b34-cd7c-44b8-9b29-4f921a9e4d5a", // Monday - LUXURY TRASH
        2: "wrld_9806f25c-0644-4ed7-a3b9-404763bd7dbc", // Tuesday - The Fishing Mall
        3: "wrld_a1caec89-3313-42d3-977a-3f8ac819a5a9", // Wednesday - Retrocubic Nexus
        4: "wrld_94d6eb87-7246-4dd8-81c0-cb1f468f096a", // Thursday - Cunks Coughing City
        5: "wrld_991916a7-6c03-422f-9fe5-cd74f7d796b8", // Friday - ≺ ≻ ≺ CASINO
        6: "wrld_72b30439-62a0-4c0d-a0e6-b3eb7292d355"  // Saturday - YES?
    };

    // Instance IDs for special recurring events
    // Use null for regular daily events that use the day number as instance ID
    const WEEKDAY_INSTANCE_IDS: Record<number, string | null> = {
        0: null, // Sunday - regular daily event
        1: null, // Monday - regular daily event
        2: null, // Tuesday - regular daily event
        3: null, // Wednesday - regular daily event
        4: null, // Thursday - regular daily event
        5: null, // Friday - CASINO now uses day number like other events
        6: null  // Saturday - regular daily event
    };

    // For backward compatibility
    const WORLD_IDS: Record<number, string> = WEEKDAY_WORLD_IDS;

    const VRC_GROUP_ID: string = "grp_2b910dc4-e984-4fd5-813c-877edcea29d2";
    const locations: string[] = [
        "YES?",              // Sunday (0)
        "LUXURY TRASH",      // Monday (1)
        "The Fishing Mall",  // Tuesday (2)
        "Retrocubic Nexus",  // Wednesday (3)
        "Cunks Coughing City", // Thursday (4)
        "≺ ≻ ≺ CASINO",      // Friday (5)
        "YES?"               // Saturday (6)
    ];
    let specialDaysMap = new Map<number, unknown>();
    interface SpecialDayInfo {
        name: string;
        description?: string;
        link?: string;
        css_class?: string;
    }
    let dailySpecialDaysMap = new Map<number, SpecialDayInfo>();
    window.timerElementsChecked = false;
    window.timerElementsMissing = false;

    // --- URLs for Data ---
    const PRIMARY_DATA_URL: string = "https://gist.githubusercontent.com/TheZiver/13fc44e6b228346750401f7fbfc995ed/raw"; // For special days and products
    const COMMUNITY_DATA_URL: string = "https://gist.githubusercontent.com/TheZiver/9fdd3f8c495098ffa0beceece373d382/raw"; // Specifically for community lists/info
    const CACHE_BUSTER = `t=${new Date().getTime()}`;
    const ROSE_FISH_MEMBERS_URL: string = "https://gist.githubusercontent.com/TheZiver/9b85c8b8b6c1b4caa17dda8d37dc18ac/raw"; // For Rose Fish members list

    // --- Element Selectors (Placeholders) ---
    let introElement: HTMLElement | null,
        /* meaningElement removed */ principlesListElement: HTMLElement | null,
        principlesNoteElement: HTMLElement | null,
        calendarGrid: HTMLElement | null,
        monthYearDisplay: HTMLElement | null,
        weekdaysContainer: HTMLElement | null,
        dailyInfoElement: HTMLElement | null,
        dailyDescElement: HTMLElement | null,
        dailyWarnElement: HTMLElement | null,
        dailyRulesElement: HTMLElement | null,
        countdownContainer: HTMLElement | null,
        countdownTimerDisplay: HTMLElement | null,
        countdownDayLabel: HTMLElement | null,
        closingCountdownContainer: HTMLElement | null,
        closingCountdownTimerDisplay: HTMLElement | null,
        closingCountdownDayLabel: HTMLElement | null,
        happeningNowContainer: HTMLElement | null,
        happeningNowMessage: HTMLElement | null,
        happeningNowLink: HTMLElement | null,
        verifiedInfoElement: HTMLElement | null,
        certifiedInfoElement: HTMLElement | null,
        verifiedListElement: HTMLElement | null,
        certifiedListElement: HTMLElement | null,
        rosefishInfoElement: HTMLElement | null,
        rosefishVoteInfoElement: HTMLElement | null,
        rosefishGuidelinesElement: HTMLElement | null,
        rosefishMembersListElement: HTMLElement | null,
        luxuryMottoElement: HTMLElement | null,
        luxuryProductsListElement: HTMLElement | null,
        prevMonthButton: HTMLElement | null,
        nextMonthButton: HTMLElement | null,
        gotoTodayButton: HTMLElement | null,
        startSunButton: HTMLElement | null,
        startMonButton: HTMLElement | null,
        knownInfoElement: HTMLElement | null,
        knownListElement: HTMLElement | null,
        registeredInfoElement: HTMLElement | null,
        registeredListElement: HTMLElement | null,
        fishStatusListElement: HTMLElement | null;

    // Function to get references to all elements after DOM is ready
    function getAllElements(): void {
        introElement = document.getElementById('community-intro');
        // meaningElement removed
        principlesListElement = document.getElementById('principles-list');
        principlesNoteElement = document.getElementById('principles-additional-note');
        calendarGrid = document.getElementById('calendar-grid');
        monthYearDisplay = document.getElementById('cal-month-year');
        weekdaysContainer = document.getElementById('calendar-weekdays');
        dailyInfoElement = document.getElementById('daily-extra-info');
        dailyDescElement = document.getElementById('daily-description');
        dailyWarnElement = document.getElementById('daily-warning');
        dailyRulesElement = document.getElementById('daily-rules');
        countdownContainer = document.getElementById('countdown-container');
        countdownTimerDisplay = document.getElementById('countdown-timer');
        countdownDayLabel = document.getElementById('countdown-day-label');
        closingCountdownContainer = document.getElementById('closing-countdown-container');
        closingCountdownTimerDisplay = document.getElementById('closing-countdown-timer');
        closingCountdownDayLabel = document.getElementById('closing-countdown-day-label');
        happeningNowContainer = document.getElementById('happening-now-container');
        happeningNowMessage = document.getElementById('happening-now-message');
        happeningNowLink = document.getElementById('happening-now-link');
        verifiedInfoElement = document.getElementById('verified-info');
        certifiedInfoElement = document.getElementById('certified-info');
        knownInfoElement = document.getElementById('known-info'); // Added selector for known info
        registeredInfoElement = document.getElementById('registered-info'); // Added selector for registered info
        verifiedListElement = document.getElementById('fish-verified-list');
        certifiedListElement = document.getElementById('fish-certified-list');
        registeredListElement = document.getElementById('fish-registered-list'); // Added selector for registered list
        knownListElement = document.getElementById('fish-known-list');
        fishStatusListElement = document.getElementById('fish-status-list'); // Added selector for FISH status list
        rosefishInfoElement = document.getElementById('rosefish-info');
        rosefishVoteInfoElement = document.getElementById('rosefish-vote-info');
        rosefishGuidelinesElement = document.getElementById('rosefish-guidelines');
        rosefishMembersListElement = document.getElementById('rosefish-members-list'); // Keep this selector
        luxuryMottoElement = document.getElementById('luxury-motto');
        luxuryProductsListElement = document.getElementById('luxury-products-list');
        prevMonthButton = document.getElementById('cal-prev-month');
        nextMonthButton = document.getElementById('cal-next-month');
        gotoTodayButton = document.getElementById('cal-goto-today');
        startSunButton = document.getElementById('cal-start-sun');
        startMonButton = document.getElementById('cal-start-mon');
    }


    // --- Loading Functions ---

    function loadIntro(data: { info?: { intro?: string } } | undefined): void {
        if (!introElement || !data?.info?.intro) return;
        introElement.textContent = data.info.intro;
    }

    function loadMeaningAndPrinciples(data: { info?: { community_principles?: { principles?: Array<{ title?: string; description?: string }>; note?: string } } } | undefined): void {
        // Principles List
        if (principlesListElement && data?.info?.community_principles?.principles) {
            principlesListElement.innerHTML = '';
            data.info.community_principles.principles.forEach((principle: { title?: string; description?: string }) => {
                const li = document.createElement('li');
                li.innerHTML = `<b>${escapeHtml(principle.title) || 'Principle'}</b>: ${escapeHtml(principle.description) || 'No description.'}`;
                principlesListElement!.appendChild(li);
            });
        } else if (principlesListElement) {
            principlesListElement.innerHTML = '<li class="error-message"><i>Could not load principles data.</i></li>';
        }

        // Principles Note (Keep this part)
        if (principlesNoteElement && data?.info?.community_principles?.note) {
            principlesNoteElement.textContent = data.info.community_principles.note;
        } else if (principlesNoteElement) {
            principlesNoteElement.textContent = '<i>Additional note not available.</i>';
        }
    }

    function loadDailyInfo(data: { daily_vrchat?: { daily_vrchat_info?: { extra_info?: string; description?: string; rules?: string; warning?: string } } } | undefined): void {
        if (dailyInfoElement && data?.daily_vrchat?.daily_vrchat_info?.extra_info) {
             dailyInfoElement.innerHTML = `<p>${escapeHtml(data.daily_vrchat.daily_vrchat_info.extra_info).replace(/\n/g, '<br>')}</p>`;
        } else if (dailyInfoElement) {
             dailyInfoElement.innerHTML = '<p><i>Event details not available.</i></p>';
        }

        if (dailyDescElement && data?.daily_vrchat?.daily_vrchat_info?.description) {
             dailyDescElement.innerHTML = `<p>${escapeHtml(data.daily_vrchat.daily_vrchat_info.description).replace(/\n/g, '<br>')}</p>`;
        } else if (dailyDescElement) {
            dailyDescElement.innerHTML = '<p><i>Description not available.</i></p>';
        }

        if (dailyRulesElement && data?.daily_vrchat?.daily_vrchat_info?.rules) {
             dailyRulesElement.innerHTML = data.daily_vrchat.daily_vrchat_info.rules;
        } else if (dailyRulesElement) {
             dailyRulesElement.innerHTML = '<i>Rules not available.</i>';
        }

        if (dailyWarnElement && data?.daily_vrchat?.daily_vrchat_info?.warning) {
             dailyWarnElement.innerHTML = `<p class="warning">${escapeHtml(data.daily_vrchat.daily_vrchat_info.warning).replace(/\n/g, '<br>')}</p>`;
        } else if (dailyWarnElement) {
             dailyWarnElement.innerHTML = '<p class="warning"><i>Warning not available.</i></p>';
        }
    }

    function loadCommunityInfo(data: { fish_communities?: { verified_info?: string; certified_info?: string; known_info?: string } } | undefined): void {
        if (verifiedInfoElement && data?.fish_communities?.verified_info) {
            verifiedInfoElement.innerHTML = `<p>${escapeHtml(data.fish_communities.verified_info).replace(/\n/g, '<br>')}</p>`;
        } else if (verifiedInfoElement) {
             verifiedInfoElement.innerHTML = '<p><i>Verification info not available.</i></p>';
        }

        // Skip loading certified info from JSON if it's already populated in HTML
        if (certifiedInfoElement && certifiedInfoElement.innerHTML.trim() === '') {
            if (data?.fish_communities?.certified_info && data.fish_communities.certified_info.trim() !== '') {
                certifiedInfoElement.innerHTML = `<p>${escapeHtml(data.fish_communities.certified_info).replace(/\n/g, '<br>')}</p>`;
            } else {
                certifiedInfoElement.innerHTML = '<p><i>Certification info not available.</i></p>';
            }
        }

       // Add handling for known_info
       if (knownInfoElement && data?.fish_communities?.known_info) {
           knownInfoElement.innerHTML = `<p>${escapeHtml(data.fish_communities.known_info).replace(/\n/g, '<br>')}</p>`;
       } else if (knownInfoElement) {
            knownInfoElement.innerHTML = '<p><i>Known community info not available.</i></p>';
       }
   }

    function loadFishGroups(data: { community_groups?: Array<{
        group_name?: string;
        owner?: string;
        tags?: string[];
        icon_url?: string;
        member_count?: number;
        group_link?: string;
        group_links?: string[];
        status?: string;
    }> } | undefined): void {

        const communities = data?.community_groups;

        if (!verifiedListElement && !certifiedListElement && !registeredListElement && !knownListElement && !fishStatusListElement) {
            return;
        }

        if (!Array.isArray(communities)) {
             // Keep error message generic, or specify path mismatch
             console.error("Community groups data is not an array or is missing at data.community_groups. Structure received:", data);


             if(verifiedListElement) verifiedListElement.innerHTML = '<li class="error-message"><i>Could not load communities data (invalid structure).</i></li>';
             if(certifiedListElement) certifiedListElement.innerHTML = '<li class="error-message"><i>Could not load communities data (invalid structure).</i></li>';
             if(registeredListElement) registeredListElement.innerHTML = '<li class="error-message"><i>Could not load communities data (invalid structure).</i></li>';
             if(knownListElement) knownListElement.innerHTML = '<li class="error-message"><i>Could not load communities data (invalid structure).</i></li>';
             if(fishStatusListElement) fishStatusListElement.innerHTML = '<li class="error-message"><i>Could not load communities data (invalid structure).</i></li>';
             return;
        }

        // Clear any existing content
        if(verifiedListElement) verifiedListElement.innerHTML = '';
        if(certifiedListElement) certifiedListElement.innerHTML = '';
        if(registeredListElement) registeredListElement.innerHTML = '';
        if(knownListElement) knownListElement.innerHTML = '';
        if(fishStatusListElement) fishStatusListElement.innerHTML = ''; // Clear FISH status list

        let verifiedCount = 0;
        let certifiedCount = 0;
        let registeredCount = 0;
        let knownCount = 0;
        let fishStatusCount = 0; // Counter for FISH status groups

        communities.forEach((community: {
            group_name?: string;
            owner?: string;
            tags?: string[];
            icon_url?: string;
            member_count?: number;
            group_link?: string;
            group_links?: string[];
            status?: string;
        }) => {
            // Check the actual property name: 'group_name'
            if (!community || typeof community.group_name !== 'string') {
                 console.warn("Skipping community item due to missing or invalid group_name:", community);
                 return;
            }

            // Skip communities with SYSTEM tag
            if (community.tags && Array.isArray(community.tags) && community.tags.includes('SYSTEM')) {
                return;
            }

            const listItem = document.createElement('li');
            const textDiv = document.createElement('div');
            let textContentHTML = '';
            const escapedName = escapeHtml(community.group_name); // Use actual 'group_name'
            // Removed the span wrapper for ＜＞＜, rely only on escapeHtml
            textContentHTML += `<b>${escapedName}</b>`;
            // Add owner if available in JSON (it is: 'owner')
            if (community.owner) textContentHTML += `<span>${escapeHtml(community.owner)}</span>`; // Removed "Owner:" label

            textDiv.innerHTML = textContentHTML; // Set initial text content (name, owner)

            // Create a container for all icon links
            const linksContainer = document.createElement('div');
            linksContainer.classList.add('community-links-container'); // New class for styling the row

            // Add VRChat Group Link as an icon (only for FISH_VERIFIED, FISH_CERTIFIED, and FISH_REGISTERED)
            const vrchatLink = community.group_link;
            const isKnownGroup = community.tags && Array.isArray(community.tags) && community.tags.includes('FISH_KNOWN');
            const isVerifiedOrCertified = community.tags && Array.isArray(community.tags) &&
                (community.tags.includes('FISH_VERIFIED') || community.tags.includes('FISH_CERTIFIED') || community.tags.includes('FISH_REGISTERED'));

            // Only add VRChat icon link for FISH_VERIFIED, FISH_CERTIFIED, and FISH_REGISTERED groups
            // FISH_KNOWN groups will only have the image clickable, not this icon
            if (isVerifiedOrCertified && vrchatLink && (vrchatLink.startsWith('http') || vrchatLink.startsWith('vrchat://'))) {
                const a = document.createElement('a');
                a.href = escapeHtml(vrchatLink.trim());
                a.target = '_blank';
                a.rel = 'noopener noreferrer';
                a.classList.add('community-link-icon');
                a.title = 'VRChat Group';
                if (vrchatLink.startsWith('http')) {
                    const faviconUrl = getDdgFaviconUrl(vrchatLink);
                    a.innerHTML = `<img src="${faviconUrl}" alt="" class="community-link-icon-img" loading="lazy">`;
                    (a.querySelector('.community-link-icon-img') as HTMLImageElement).onerror = function(this: HTMLImageElement) { this.outerHTML = '<i class="fas fa-link"></i>'; };
                } else {
                    a.innerHTML = '<i class="si si-vrchat"></i>';
                }
                linksContainer.appendChild(a);
            }

            // External group links (only for FISH_VERIFIED, FISH_CERTIFIED, and FISH_REGISTERED)
            // FISH_KNOWN groups will only have the image clickable, not these external links
            if (isVerifiedOrCertified && Array.isArray(community.group_links) && community.group_links.length > 0) {
                community.group_links.forEach((link: string) => {
                    if (typeof link === 'string' && link.trim() !== '') {
                        const a = document.createElement('a');
                        a.href = escapeHtml(link.trim());
                        a.target = '_blank';
                        a.rel = 'noopener noreferrer';
                        a.classList.add('community-link-icon');

                        let iconTitle = 'External Link';
                        try {
                            const url = new URL(link);
                            iconTitle = url.hostname.replace(/^www\./, '');
                            setLinkIcon(a, link);
                        } catch (e: unknown) {
                            a.innerHTML = '<i class="fas fa-link"></i>';
                            console.warn(`Could not parse URL for icon: ${link}`, e);
                        }
                        a.title = escapeHtml(iconTitle);
                        linksContainer.appendChild(a);
                    }
                });
            }
            // Append the whole links container if it has links
            if (linksContainer.hasChildNodes()) {
                 textDiv.appendChild(linksContainer);
            }

            // Add member count below links if available
            if (typeof community.member_count === 'number') {
                const memberCountSpan = document.createElement('span');
                memberCountSpan.classList.add('community-member-count'); // Class for styling
                memberCountSpan.innerHTML = `<i class="fa-solid fa-user"></i> ${escapeHtml(community.member_count.toLocaleString())}`;
                textDiv.appendChild(memberCountSpan); // Append after links container
            }

            // --- Community Logo Handling (with Link and Fallback) ---
            const img = document.createElement('img');
            img.alt = `${community.group_name} Logo`;
            img.classList.add('community-logo');
            img.loading = 'lazy';

            let imageSource: string | null = null;
            let addErrorFallback = false;

            // 1. Try icon_url from JSON
            if (community.icon_url) {
                imageSource = escapeHtml(community.icon_url);
                addErrorFallback = true; // Use fallback if this URL fails
            } else {
                // 2. Try local image mapping
                const imageKey = generateCommunityImageKey(community.group_name);
                const mappedPath = imageKey ? getImagePath(imageKey) : null;
                if (mappedPath) {
                    imageSource = mappedPath;
                } else {
                    // 3. Use VRC_GROUP.png as the final fallback
                    imageSource = 'images/VRC_GROUP.png';
                    console.warn(`No icon_url or local mapping for ${community.group_name}, using VRC_GROUP.png fallback.`);
                }
            }

            img.src = imageSource;

            // Add error handler ONLY if we attempted to load icon_url
            if (addErrorFallback) {
                img.onerror = () => {
                    console.warn(`Failed to load image from icon_url: ${img.src}. Using VRC_GROUP.png fallback.`);
                    img.src = 'images/VRC_GROUP.png';
                    // Remove the error handler to prevent infinite loops if fallback also fails
                    img.onerror = null;
                };
            } else {
                 // Add a simpler error handler for local/fallback images
                 img.onerror = () => {
                     console.error(`Failed to load local/fallback image: ${img.src}`);
                     img.style.display = 'none'; // Hide if even fallback fails
                 };
            }

            // Add image link for all communities with VRChat group links
            // FISH_KNOWN groups only get this link, no other links
            if (vrchatLink && (vrchatLink.startsWith('http') || vrchatLink.startsWith('vrchat://'))) {
                const linkWrapper = document.createElement('a');
                linkWrapper.href = escapeHtml(vrchatLink.trim());
                linkWrapper.target = '_blank';
                linkWrapper.rel = 'noopener noreferrer';
                linkWrapper.title = `VRChat Group: ${community.group_name}`;
                linkWrapper.classList.add('community-logo-link');

                linkWrapper.appendChild(img);
                listItem.appendChild(linkWrapper);
            } else {
                listItem.appendChild(img); // Append the image directly if no link
            }

            listItem.appendChild(textDiv); // Append the text content div after the image/link

            if (community.tags && Array.isArray(community.tags)) {
                if (community.tags.includes('FISH_VERIFIED') && verifiedListElement) {
                    verifiedListElement.appendChild(listItem);
                    verifiedCount++;
                } else if (community.tags.includes('FISH_CERTIFIED') && certifiedListElement) {
                    certifiedListElement.appendChild(listItem);
                    certifiedCount++;
                } else if (community.tags.includes('FISH_REGISTERED') && registeredListElement) {
                    registeredListElement.appendChild(listItem);
                    registeredCount++;
                } else if (community.tags.includes('FISH_KNOWN') && knownListElement) {
                    if (!community.tags.includes('FISH_REGISTERED')) {
                        knownListElement.appendChild(listItem);
                        knownCount++;
                    }
                } else if (community.tags.includes('FISH') && fishStatusListElement) {
                    fishStatusListElement.appendChild(listItem.cloneNode(true));
                    fishStatusCount++;
                }
            } else if (community.status) {
                if (community.status === 'FISH_VERIFIED' && verifiedListElement) {
                    verifiedListElement.appendChild(listItem);
                    verifiedCount++;
                } else if (community.status === 'FISH_CERTIFIED' && certifiedListElement) {
                    certifiedListElement.appendChild(listItem);
                    certifiedCount++;
                } else if (community.status === 'FISH_REGISTERED' && registeredListElement) {
                    registeredListElement.appendChild(listItem);
                    registeredCount++;
                } else if (community.status === 'FISH_KNOWN' && knownListElement) {
                    knownListElement.appendChild(listItem);
                    knownCount++;
                } else if (community.status === 'FISH' && fishStatusListElement) {
                    fishStatusListElement.appendChild(listItem.cloneNode(true));
                    fishStatusCount++;
                }
            } else {
                if (knownListElement) {
                    knownListElement.appendChild(listItem);
                    knownCount++;
                }
            }
            // Note: Communities with FISH tag are handled separately
        });

        // Add messages if lists are empty
        if (verifiedListElement && verifiedCount === 0) {
            verifiedListElement.innerHTML = '<li><i>No verified communities listed currently.</i></li>';
        }
        if (certifiedListElement && certifiedCount === 0) {
            certifiedListElement.innerHTML = '<li><i>No certified communities listed currently.</i></li>';
        }
        if (registeredListElement && registeredCount === 0) {
            registeredListElement.innerHTML = '<li><i>No registered communities listed currently.</i></li>';
        }
        if (knownListElement && knownCount === 0) {
            knownListElement.innerHTML = '<li><i>No known communities listed currently.</i></li>';
        }
        if (fishStatusListElement && fishStatusCount === 0) { // Add message for empty FISH status list
            fishStatusListElement.innerHTML = '<li><i>No FISH status communities listed currently.</i></li>';
        }
    }

    function loadRoseFishInfo(data: { rose_fish?: { rose_fish_info?: string; vote_info?: string; avatar_guidelines?: string } } | undefined): void {
        if (rosefishInfoElement && data?.rose_fish?.rose_fish_info) {
            rosefishInfoElement.innerHTML = `<p>${escapeHtml(data.rose_fish.rose_fish_info).replace(/\n/g, '<br>')}</p>`;
        } else if (rosefishInfoElement) {
            rosefishInfoElement.innerHTML = '<p><i>Rose Fish info not available.</i></p>';
        }

        if (rosefishVoteInfoElement && data?.rose_fish?.vote_info) {
            rosefishVoteInfoElement.innerHTML = `<p>${escapeHtml(data.rose_fish.vote_info).replace(/\n/g, '<br>')}</p>`;
        } else if (rosefishVoteInfoElement) {
             rosefishVoteInfoElement.innerHTML = '<p><i>Voting info not available.</i></p>';
        }

        if (rosefishGuidelinesElement && data?.rose_fish?.avatar_guidelines) {
            let guidelinesHtml: string = escapeHtml(data.rose_fish.avatar_guidelines)
                                  .replace(/\n/g, '<br>')
                                  .replace(/\*\*(.*?)\*\*/g, '<b>$1</b>');
            rosefishGuidelinesElement.innerHTML = `<p>${guidelinesHtml}</p>`;
        } else if (rosefishGuidelinesElement) {
            rosefishGuidelinesElement.innerHTML = '<p><i>Guidelines not available.</i></p>';
        }
    }

    function loadRoseFishMembers(): void {
        if (!rosefishMembersListElement) return;

        fetch(ROSE_FISH_MEMBERS_URL)
            .then(handleResponse)
            .then((text: string) => {
                rosefishMembersListElement!.innerHTML = '';
                const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
                for (let i = 0; i < lines.length - 1; i += 2) {
                    const [name, info] = parseMemberLines(lines[i], lines[i + 1]);
                    if (name && info) {
                        rosefishMembersListElement!.appendChild(createMemberListItem(name, info));
                    }
                }
            })
            .catch((error: unknown) => {
                 console.error('Error loading Rose Fish members:', error);
                 if (rosefishMembersListElement) {
                     rosefishMembersListElement.innerHTML = '<li class="error-message"><i>Could not load members list.</i></li>';
                 }
            });
    }

    function handleResponse(response: Response): Promise<string> {
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        return response.text();
    }

    function handleResponseJson(response: Response): Promise<unknown> {
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        return response.text().then((text: string) => JSON.parse(text));
    }

    function parseMemberLines(nameLine: string, infoLine: string): [string | null, string | null] {
        const tagRegex = /<size=\d+>\s*(.*?)\s*<\/size>/;
        const nameMatch = nameLine.trim().match(tagRegex);
        const infoMatch = infoLine.trim().match(tagRegex);

        if (!nameMatch || !infoMatch) {
            console.warn(`Could not parse lines: "${nameLine}" or "${infoLine}"`);
            return [null, null];
        }
        return [nameMatch[1], infoMatch[1]];
    }

    function createMemberListItem(name: string, info: string): HTMLLIElement {
        const li = document.createElement('li');
        const nameHeading = document.createElement('h4');
        nameHeading.textContent = name;

        const infoParagraph = document.createElement('p');
        infoParagraph.textContent = info;

        li.appendChild(nameHeading);
        li.appendChild(infoParagraph);
        return li;
    }

    function handleMemberError(error: unknown): void {
        console.error('Error loading members:', error);
        if (rosefishMembersListElement) {
            rosefishMembersListElement.innerHTML = '<li>Error loading members. Please try again later.</li>';
        }
    }

    function loadProducts(data: { store?: { products?: Array<{ item: string; link: string; price?: string }> } } | undefined): void {
        if (!data?.store?.products || !Array.isArray(data.store.products) || !luxuryProductsListElement) {
            return;
        }

        // Clear loading message
        luxuryProductsListElement.innerHTML = '';

        // Create product grid
        const productsContainer = document.getElementById('products-container');
        if (productsContainer) {
            productsContainer.innerHTML = ''; // Clear loading message

            data.store.products.forEach((product: { item: string; link: string; price?: string }) => {
                if (!product.item || !product.link) return;

                const productDiv = document.createElement('div');
                productDiv.className = 'product-item';

                const productLink = document.createElement('a');
                productLink.href = product.link;
                productLink.target = '_blank';
                productLink.rel = 'noopener noreferrer';
                productLink.className = 'product-link';
                productLink.textContent = product.item;

                const productPrice = document.createElement('div');
                productPrice.className = 'product-price';
                productPrice.textContent = product.price || '';

                productDiv.appendChild(productLink);
                productDiv.appendChild(productPrice);
                productsContainer.appendChild(productDiv);
            });
        }
    }

    // --- Calendar Rendering Functions ---

    function processSpecialDays(data: { daily_vrchat?: {
        special_days?: Array<{ day: number; name: string; description?: string; link?: string; css_class?: string }>;
        winner?: Array<{ day: number; name: string; description?: string; link?: string; css_class?: string; gif_url?: string; spun_at?: string }>;
        "winner "?: Array<{ day: number; name: string; description?: string; link?: string; css_class?: string; gif_url?: string; spun_at?: string }>;
        wheel_spin_day?: number;
        wheel_spin_hour?: number;
        wheel_spin_minute?: number;
    } } | undefined): void {
        specialDaysMap.clear();
        dailySpecialDaysMap.clear();

        if (data?.daily_vrchat && Array.isArray(data.daily_vrchat.special_days)) {
            data.daily_vrchat.special_days.forEach((item: { day: number; name: string; description?: string; link?: string; css_class?: string }) => {
                if (item && typeof item.day === 'number' && Number.isInteger(item.day) && item.day >= 0 && typeof item.name === 'string' && item.name.trim() !== '') {
                    dailySpecialDaysMap.set(item.day, {
                        name: item.name,
                        description: item.description,
                        link: item.link,
                        css_class: item.css_class
                    });
                } else { console.warn("Skipping invalid daily-number-based special day entry:", item); }
            });
        }

        const winnerArray = data?.daily_vrchat?.["winner"] || data?.daily_vrchat?.["winner "];
        if (Array.isArray(winnerArray)) {
            winnerArray.forEach((item: { day: number; name: string; description?: string; link?: string; css_class?: string; gif_url?: string; spun_at?: string }) => {
                if (item && typeof item.day === 'number' && Number.isInteger(item.day) && item.day >= 0 && typeof item.name === 'string' && item.name.trim() !== '') {
                    if (!dailySpecialDaysMap.has(item.day)) {
                        dailySpecialDaysMap.set(item.day, {
                            name: item.name,
                            description: item.description,
                            link: item.link,
                            css_class: item.css_class || 'random-day'
                        });
                    }
                } else { console.warn("Skipping invalid winner entry:", item); }
            });

            // Find latest winner by spun_at and update the spin GIF
            const spinSection = document.getElementById('daily-spin-section');
            if (spinSection) {
                const spinImg = spinSection.querySelector('.daily-spin-gif') as HTMLImageElement | null;
                if (spinImg) {
                    let latestGifUrl: string | null = null;
                    let latestDay: number = 0;
                    let latestDate: Date | null = null;
                    winnerArray.forEach((item: { day: number; gif_url?: string; spun_at?: string }) => {
                        if (item && item.gif_url && item.spun_at) {
                            const d = new Date(item.spun_at);
                            if (!isNaN(d.getTime()) && (latestDate === null || d > latestDate)) {
                                latestDate = d;
                                latestGifUrl = item.gif_url;
                                latestDay = item.day;
                            }
                        }
                    });
                    if (latestGifUrl) {
                        spinImg.src = latestGifUrl;
                        spinImg.alt = "Wheel Spin for Day " + latestDay;
                    }
                }
            }
        }
    }

    function renderCalendar(month: number, year: number): void {
        if (!calendarGrid || !monthYearDisplay || !weekdaysContainer) {
             console.error("Calendar elements not found when trying to render!");
             if(calendarGrid) calendarGrid.innerHTML = "<p class='error-message' style='grid-column: 1 / -1; text-align: center;'><i>Error: Calendar elements missing.</i></p>";
             return;
        }

       // Removed check for window.communityData as processSpecialDays handles data dependency now.
       // if (!window.communityData) { ... }

       // Check if the map is populated, processSpecialDays should have run before this.
       if (dailySpecialDaysMap.size === 0) {
            console.warn("Special days map is empty when trying to render calendar. Data might be missing or processing failed.");
            // Optionally, display an error or attempt reprocessing if feasible, but avoid reprocessing with non-existent global data.
            // processSpecialDays(window.communityData); // DO NOT REPROCESS WITH GLOBAL DATA
        }

        monthYearDisplay.textContent = `${monthNames[month]} ${year}`;
        weekdaysContainer.innerHTML = '';
        const weekdayNamesShort: string[] = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

        // Always show all weekdays, respecting the start day setting
        let orderedWeekdays: string[] = (startDayOfWeekSetting === 1)
            ? weekdayNamesShort
            : [...weekdayNamesShort.slice(6), ...weekdayNamesShort.slice(0, 6)];

        orderedWeekdays.forEach((dayName: string) => {
            const weekdayCell = document.createElement('div');
            weekdayCell.classList.add('weekday-header');
            weekdayCell.textContent = dayName;
            weekdaysContainer!.appendChild(weekdayCell);
        });

        calendarGrid.innerHTML = '';
        const firstDayOfMonth = new Date(Date.UTC(year, month, 1));
        const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
        const lastDayOfPrevMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
        const firstDayIndex = firstDayOfMonth.getUTCDay();
        let startingDayOffset = (firstDayIndex - startDayOfWeekSetting + 7) % 7;

        try {
            // Create all cells as normal - CSS will handle hiding cells on small screens
            for (let i = 0; i < startingDayOffset; i++) {
                calendarGrid!.appendChild(createDayCell(lastDayOfPrevMonth - startingDayOffset + 1 + i, true));
            }
            for (let day = 1; day <= daysInMonth; day++) {
                const cellDate = new Date(Date.UTC(year, month, day));
                const isToday: boolean = (year === todayUTC.getUTCFullYear() && month === todayUTC.getUTCMonth() && day === todayUTC.getUTCDate());
                calendarGrid!.appendChild(createDayCell(day, false, cellDate, isToday));
            }
            const totalCellsRendered = startingDayOffset + daysInMonth;
            const remainingCells = (7 - (totalCellsRendered % 7)) % 7;
            for (let i = 0; i < remainingCells; i++) {
                calendarGrid!.appendChild(createDayCell(i + 1, true));
            }

            // On small screens, CSS will hide Fri, Sat, Sun cells using nth-child selectors
        } catch (error: unknown) {
            console.error("Error occurred while creating calendar day cells:", error);
            const errorMessage: string = error instanceof Error ? error.message : String(error);
            calendarGrid!.innerHTML = `<p class='error-message' style='grid-column: 1 / -1; text-align: center;'><i>Error generating calendar days: ${escapeHtml(errorMessage)}</i></p>`;
        }
    }

    function createDayCell(dayNumber: number, isOtherMonth: boolean, cellDate: Date | null = null, isToday: boolean = false): HTMLDivElement {
        // Create wrapper to maintain aspect ratio
        const wrapper = document.createElement('div');
        wrapper.classList.add('calendar-day-wrapper');

        const dayCell = document.createElement('div');
        dayCell.classList.add('calendar-day');
        const dayNumberSpan = document.createElement('span');
        dayNumberSpan.classList.add('day-number');
        dayNumberSpan.textContent = String(dayNumber);

        if (isOtherMonth) {
            dayCell.classList.add('other-month');
            dayCell.appendChild(dayNumberSpan);
        } else if (cellDate) {
            let isHandled = false;
            const dailyDay = calculateDailyVrchatDay(cellDate);

            if (dailyDay !== null && dailySpecialDaysMap.has(dailyDay)) {
                const dailySpecialDay = dailySpecialDaysMap.get(dailyDay)!;
                dayCell.classList.add('special-day');
                if (dailySpecialDay.css_class) dayCell.classList.add(dailySpecialDay.css_class);
                const linkHref = dailySpecialDay.link;
                const linkTitle = dailySpecialDay.description || dailySpecialDay.name;
                const wrapperElement: HTMLElement = document.createElement(linkHref ? 'a' : 'div');
                if (linkHref) {
                    (wrapperElement as HTMLAnchorElement).href = linkHref;
                    (wrapperElement as HTMLAnchorElement).target = "_blank";
                    (wrapperElement as HTMLAnchorElement).rel = "noopener noreferrer";
                }
                if (linkTitle) wrapperElement.title = linkTitle;
                wrapperElement.appendChild(dayNumberSpan);
                const specialNameSpan = document.createElement('span');
                specialNameSpan.classList.add('event-location');
                if (dailySpecialDay.name) {
                   specialNameSpan.innerHTML = escapeHtml(dailySpecialDay.name).replace(/\n/g, '<br>');
                } else {
                   specialNameSpan.textContent = '';
                }
                wrapperElement.appendChild(specialNameSpan);
                dayCell.appendChild(wrapperElement);
                isHandled = true;
            }

            // Handle weekday-specific events (but only if not already handled by special days)
            if (!isHandled) {
                const dayOfWeek = cellDate.getUTCDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
                const locationName = locations[dayOfWeek];
                const worldId = WEEKDAY_WORLD_IDS[dayOfWeek];
                const customInstanceId = WEEKDAY_INSTANCE_IDS[dayOfWeek];

                // If this day has a custom instance ID, it's a special recurring event
                if (customInstanceId !== null) {
                    // This is a special recurring event (like Friday CASINO)
                    // No special styling for regular recurring events - only special days from JSON get highlighted

                    const eventLink = document.createElement('a');
                    const instanceParams = `~group(${VRC_GROUP_ID})~groupAccessType(public)~region(eu)`;
                    eventLink.href = `https://vrchat.com/home/launch?worldId=${worldId}&instanceId=${customInstanceId}${instanceParams}`;
                    eventLink.target = "_blank";
                    eventLink.rel = "noopener noreferrer";
                    eventLink.title = `Join the ${locationName}`;
                    eventLink.appendChild(dayNumberSpan);

                    // Add the daily number for consistency with other days
                    if (dailyDay !== null) {
                        const suffix = getOrdinalSuffix(dailyDay);
                        const eventNumSpan = document.createElement('span');
                        eventNumSpan.classList.add('daily-event-num');
                        eventNumSpan.textContent = `${dailyDay}${suffix}`;
                        eventLink.appendChild(eventNumSpan);
                    }

                    const eventNameSpan = document.createElement('span');
                    eventNameSpan.classList.add('event-location');
                    eventNameSpan.innerHTML = locationName.replace('≺ ≻ ≺', '＜＞＜'); // Replace ASCII with proper characters if needed
                    eventNameSpan.title = locationName; // Show full name on hover
                    eventLink.appendChild(eventNameSpan);

                    dayCell.appendChild(eventLink);
                    isHandled = true;
                }
            }

            if (!isHandled && dailyDay !== null) {
                const suffix = getOrdinalSuffix(dailyDay);
                const instanceId = dailyDay;
                const dayOfWeek = cellDate.getUTCDay();
                const worldId = WEEKDAY_WORLD_IDS[dayOfWeek];
                const locationName = locations[dayOfWeek];
                const instanceParams = `~group(${VRC_GROUP_ID})~groupAccessType(public)~region(eu)`;
                const vrchatLink = `https://vrchat.com/home/launch?worldId=${worldId}&instanceId=${instanceId}${instanceParams}`;

                const dayLink = document.createElement('a');
                dayLink.href = vrchatLink;
                dayLink.target = "_blank";
                dayLink.rel = "noopener noreferrer";
                dayLink.title = `Join Daily VRChat #${dailyDay}${suffix}`;
                dayLink.appendChild(dayNumberSpan);

                const eventNumSpan = document.createElement('span');
                eventNumSpan.classList.add('daily-event-num');
                eventNumSpan.textContent = `${dailyDay}${suffix}`;
                dayLink.appendChild(eventNumSpan);

                if (locationName) {
                    const locationSpan = document.createElement('span');
                    locationSpan.classList.add('event-location');
                    locationSpan.textContent = locationName;
                    locationSpan.title = locationName; // Show full name on hover
                    dayLink.appendChild(locationSpan);
                }

                dayCell.appendChild(dayLink);
                isHandled = true;
            }

            if (!isHandled) {
                dayCell.appendChild(dayNumberSpan);
            }
            if (isToday) {
                dayCell.classList.add('today');
                // Add fish emoji for current day - append to the link if it exists
                const fishEmoji = document.createElement('span');
                fishEmoji.classList.add('today-fish');
                fishEmoji.textContent = '🐟';
                const linkElement = dayCell.querySelector('a');
                if (linkElement) {
                    linkElement.appendChild(fishEmoji);
                } else {
                    dayCell.appendChild(fishEmoji);
                }
            }
        } else {
            dayCell.appendChild(dayNumberSpan);
        }

        // Add the day cell to the wrapper and return the wrapper
        wrapper.appendChild(dayCell);
        return wrapper;
    }


    // --- Timer Update Functions ---
    function updateEventTimers(): void {
         if (!window.timerElementsChecked) {
            if (!countdownContainer || !countdownTimerDisplay || !countdownDayLabel ||
                !closingCountdownContainer || !closingCountdownTimerDisplay || !closingCountdownDayLabel ||
                !happeningNowContainer || !happeningNowMessage || !happeningNowLink)
            {
                 console.warn("One or more timer display elements missing. Timers disabled for this page.");
                 window.timerElementsMissing = true;
            }
             window.timerElementsChecked = true;
        }
        if (window.timerElementsMissing) return;
        try {
            const nowUTC = new Date();
            const nowUTCMillis = nowUTC.getTime();
            let nextStartUTC = new Date(Date.UTC(nowUTC.getUTCFullYear(), nowUTC.getUTCMonth(), nowUTC.getUTCDate(), 21, 0, 0, 0));
            if (nowUTCMillis >= nextStartUTC.getTime()) {
                nextStartUTC.setUTCDate(nextStartUTC.getUTCDate() + 1);
            }
            const diffToStart = nextStartUTC.getTime() - nowUTCMillis;
            const startDayNumber = calculateDailyVrchatDay(nextStartUTC);
            const startDaySuffix = getOrdinalSuffix(startDayNumber);
            countdownDayLabel!.textContent = (startDayNumber !== null) ? `${startDayNumber}${startDaySuffix}` : "---";
            countdownTimerDisplay!.textContent = formatTimeDifference(diffToStart);
            countdownContainer!.style.display = 'block';

            let nextCloseUTC = new Date(Date.UTC(nowUTC.getUTCFullYear(), nowUTC.getUTCMonth(), nowUTC.getUTCDate(), 23, 0, 0, 0));
            if (nowUTCMillis >= nextCloseUTC.getTime()) {
                nextCloseUTC.setUTCDate(nextCloseUTC.getUTCDate() + 1);
            }
            const diffToClose = nextCloseUTC.getTime() - nowUTCMillis;
            let closeEventDayUTC = new Date(nextCloseUTC);
            closeEventDayUTC.setUTCHours(21, 0, 0, 0);
            const closeDayNumber = calculateDailyVrchatDay(closeEventDayUTC);
            const closeDaySuffix = getOrdinalSuffix(closeDayNumber);
            closingCountdownDayLabel!.textContent = (closeDayNumber !== null) ? `${closeDayNumber}${closeDaySuffix}` : "---";
            closingCountdownTimerDisplay!.textContent = formatTimeDifference(diffToClose);
            closingCountdownContainer!.style.display = 'block';

            const todayStartUTC = new Date(Date.UTC(nowUTC.getUTCFullYear(), nowUTC.getUTCMonth(), nowUTC.getUTCDate(), 21, 0, 0, 0));
            const todayCloseUTC = new Date(Date.UTC(nowUTC.getUTCFullYear(), nowUTC.getUTCMonth(), nowUTC.getUTCDate(), 23, 0, 0, 0));

            if (nowUTCMillis >= todayStartUTC.getTime() && nowUTCMillis < todayCloseUTC.getTime()) {
                const currentDayNumber = calculateDailyVrchatDay(todayStartUTC);
                const currentDaySuffix = getOrdinalSuffix(currentDayNumber);
                const instanceId = currentDayNumber;

                if (instanceId !== null) {
                     const dayOfWeek = todayStartUTC.getUTCDay();
                     const worldId = WEEKDAY_WORLD_IDS[dayOfWeek];
                     const customInstanceId = WEEKDAY_INSTANCE_IDS[dayOfWeek];
                     const locationName = locations[dayOfWeek];
                     const instanceParams = `~group(${VRC_GROUP_ID})~groupAccessType(public)~region(eu)`;

                     // Use custom instance ID if available, otherwise use the day number
                     const finalInstanceId = customInstanceId !== null ? customInstanceId : instanceId;
                     const vrchatLink = `https://vrchat.com/home/launch?worldId=${worldId}&instanceId=${finalInstanceId}${instanceParams}`;

                     // Show location name in the happening now message if available
                     const locationText = locationName ? ` at ${locationName}` : '';
                     happeningNowMessage!.textContent = `DAILY VRCHAT (${currentDayNumber}${currentDaySuffix})${locationText} IS CURRENTLY HAPPENING`;
                     (happeningNowLink as HTMLAnchorElement).href = vrchatLink;
                     happeningNowContainer!.style.display = 'block';
                } else {
                     happeningNowContainer!.style.display = 'none';
                     console.error("Could not calculate instance ID during event window.");
                }
            } else {
                happeningNowContainer!.style.display = 'none';
            }
        } catch (error: unknown) {
            console.error("Error in updateEventTimers:", error);
            displayTimerErrorState("Error updating timers.");
        }
    }

    function updateWheelSpinTimer(): void {
        const spinCountdown = document.getElementById('spin-countdown-container');
        const spinTimer = document.getElementById('spin-countdown-timer');
        if (!spinCountdown || !spinTimer || !window.wheelSpinConfig) return;

        const now = new Date();
        const nowUTC = now.getTime();
        const cfg = window.wheelSpinConfig;

        const target = new Date(Date.UTC(
            now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(),
            cfg.hour, cfg.minute, 0, 0
        ));
        let daysUntil = (cfg.day - now.getUTCDay() + 7) % 7;
        target.setUTCDate(target.getUTCDate() + daysUntil);

        if (nowUTC >= target.getTime()) {
            target.setUTCDate(target.getUTCDate() + 7);
        }

        const diff = target.getTime() - nowUTC;
        spinTimer.textContent = diff <= 0 ? "Spinning now!" : formatTimeDifference(diff);
        spinCountdown.style.display = 'block';
    }

    function formatTimeDifference(differenceMillis: number): string {
        if (differenceMillis <= 0) return "Now / Very Soon!";
        const totalSeconds = Math.max(0, Math.floor(differenceMillis / 1000));
        const days = Math.floor(totalSeconds / (60 * 60 * 24));
        const hours = Math.floor((totalSeconds % (60 * 60 * 24)) / (60 * 60));
        const minutes = Math.floor((totalSeconds % (60 * 60)) / 60);
        const seconds = totalSeconds % 60;
        let timeString = "";
        if (days > 0) timeString += `${days}d `;
        timeString += `${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s`;
        return timeString.trim();
    }
    function displayTimerErrorState(message: string): void {
         console.error(message);
         if (!window.timerElementsMissing) {
             if (countdownContainer) { countdownContainer.style.display = 'block'; }
             if (countdownDayLabel) { countdownDayLabel.textContent = "Err"; }
             if (countdownTimerDisplay) { countdownTimerDisplay.textContent = "Error"; }
             if (closingCountdownContainer) { closingCountdownContainer.style.display = 'block'; }
             if (closingCountdownDayLabel) { closingCountdownDayLabel.textContent = "Err"; }
             if (closingCountdownTimerDisplay) { closingCountdownTimerDisplay.textContent = "Error"; }
             if (happeningNowContainer) { happeningNowContainer.style.display = 'none'; }
         }
    }

    // --- Calendar Navigation / Settings ---
    function goToPrevMonth(): void {
        currentMonth--; if (currentMonth < 0) { currentMonth = 11; currentYear--; }
        renderCalendar(currentMonth, currentYear);
    }
    function goToNextMonth(): void {
        currentMonth++; if (currentMonth > 11) { currentMonth = 0; currentYear++; }
        renderCalendar(currentMonth, currentYear);
    }
    function goToToday(): void {
        const now = new Date(); const nowMonth = now.getUTCMonth(); const nowYear = now.getUTCFullYear();
        if (currentMonth !== nowMonth || currentYear !== nowYear) {
            currentMonth = nowMonth; currentYear = nowYear;
            renderCalendar(currentMonth, currentYear);
        }
    }
    function updateStartDaySelection(newStartDay: number): void {
        if (startDayOfWeekSetting === newStartDay || !startSunButton || !startMonButton) return;
        startDayOfWeekSetting = newStartDay;
        localStorage.setItem('calendarStartDay', newStartDay.toString());
        startSunButton.classList.toggle('active', newStartDay === 0);
        startMonButton.classList.toggle('active', newStartDay === 1);
        if (calendarGrid) renderCalendar(currentMonth, currentYear);
    }

    // Load the YouTube embed only after a click, so the third-party player
    // cannot spam errors or grow memory while the page sits open.
    function initVideoFacade(): void {
        const facade = document.querySelector<HTMLButtonElement>('.video-facade');
        if (!facade) return;
        facade.addEventListener('click', function(): void {
            const id = facade.dataset.videoId;
            if (!id) return;
            const iframe = document.createElement('iframe');
            iframe.src = `https://www.youtube.com/embed/${id}?autoplay=1`;
            iframe.title = 'YouTube video player';
            iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
            iframe.referrerPolicy = 'strict-origin-when-cross-origin';
            iframe.allowFullscreen = true;
            facade.replaceWith(iframe);
        }, { once: true });
    }

    /**
     * === WEBSITE INITIALIZATION ===
     * Main function that runs when the page loads
     * - Initializes all page elements
     * - Loads data from external sources
     * - Sets up event listeners
     */
    function initializePage(): void {
        // Get references to all elements needed by the script
        getAllElements();
        initVideoFacade();

        // Load products data immediately since it's needed for the current page
        if (luxuryProductsListElement) {
            fetch(`${PRIMARY_DATA_URL}?${CACHE_BUSTER}`)
                .then((response: Response) => response.json())
                .then((data: unknown) => {
                    loadProducts(data as { store?: { products?: Array<{ item: string; link: string; price?: string }> } });
                })
                .catch((error: unknown) => {
                    console.error('Error loading products data:', error);
                    const productsContainer = document.getElementById('products-container');
                    if (productsContainer) {
                        productsContainer.innerHTML = '<div class="loading-message">Error loading products. Please try again later.</div>';
                    }
                });
        }

        // Set up calendar start day buttons if they exist
        const savedStartDay = localStorage.getItem('calendarStartDay');
        if (savedStartDay && (savedStartDay === '0' || savedStartDay === '1')) {
            startDayOfWeekSetting = parseInt(savedStartDay, 10);
        }
        if (startSunButton && startMonButton) {
             startSunButton.classList.toggle('active', startDayOfWeekSetting === 0);
             startMonButton.classList.toggle('active', startDayOfWeekSetting === 1);
             prevMonthButton?.addEventListener('click', goToPrevMonth);
             nextMonthButton?.addEventListener('click', goToNextMonth);
             gotoTodayButton?.addEventListener('click', goToToday);
             startSunButton.addEventListener('click', () => updateStartDaySelection(0));
             startMonButton.addEventListener('click', () => updateStartDaySelection(1));
        }
        if (monthYearDisplay) monthYearDisplay.textContent = "Loading...";

        /**
         * === DATA LOADING SECTION ===
         * The website loads content from external JSON files
         * - PRIMARY_DATA_URL: Main content for all pages
         * - COMMUNITY_DATA_URL: Community-specific information
         *
         * To customize content, edit these JSON files
         */
        Promise.resolve()
            .then(() => fetch(`${PRIMARY_DATA_URL}?${CACHE_BUSTER}`, { cache: "no-store" }).then(handleResponseJson))
            .then((primaryData: unknown) => {
                const pd = primaryData as {
                    daily_vrchat?: {
                        special_days?: Array<{ day: number; name: string; description?: string; link?: string; css_class?: string }>;
                        winner?: Array<{ day: number; name: string; description?: string; link?: string; css_class?: string; gif_url?: string; spun_at?: string }>;
                        "winner "?: Array<{ day: number; name: string; description?: string; link?: string; css_class?: string; gif_url?: string; spun_at?: string }>;
                        wheel_spin_day?: number;
                        wheel_spin_hour?: number;
                        wheel_spin_minute?: number;
                    };
                    store?: { products?: Array<{ item: string; link: string; price?: string }> };
                };
                processSpecialDays(pd);
                loadProducts(pd);

                // Extract wheel spin schedule from gist data
                const dv = pd?.daily_vrchat;
                if (dv && typeof dv.wheel_spin_day === 'number') {
                    // Convert Python weekday (Monday=0) to JS weekday (Sunday=0)
                    window.wheelSpinConfig = {
                        day: (dv.wheel_spin_day + 1) % 7,
                        hour: dv.wheel_spin_hour ?? 22,
                        minute: dv.wheel_spin_minute ?? 50
                    };
                }

                loadRoseFishMembers();

                if (calendarGrid && monthYearDisplay && weekdaysContainer) {
                    renderCalendar(currentMonth, currentYear);
                }

                updateEventTimers();
                updateWheelSpinTimer();
                if (!window.timerElementsMissing) {
                   setInterval(updateEventTimers, 1000);
                   setInterval(updateWheelSpinTimer, 1000);
                }

                document.addEventListener('click', function(e: MouseEvent) {
                    const target = e.target;
                    if (target instanceof HTMLImageElement && target.src && target.src.includes('daily_vrchat')) {
                        e.preventDefault();
                        e.stopPropagation();
                        const now = new Date();
                        const todayUTC = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
                        const dailyDay = calculateDailyVrchatDay(todayUTC);
                        
                        if (dailyDay !== null) {
                            let vrchatLink: string | null = null;
                            
                            if (dailySpecialDaysMap.has(dailyDay)) {
                                const specialDay = dailySpecialDaysMap.get(dailyDay)!;
                                if (specialDay.link) {
                                    vrchatLink = specialDay.link;
                                }
                            }
                            
                            if (!vrchatLink) {
                                const dayOfWeek = todayUTC.getUTCDay();
                                const worldId = WEEKDAY_WORLD_IDS[dayOfWeek];
                                const instanceId = dailyDay;
                                const instanceParams = `~group(${VRC_GROUP_ID})~groupAccessType(public)~region(eu)`;
                                vrchatLink = `https://vrchat.com/home/launch?worldId=${worldId}&instanceId=${instanceId}${instanceParams}`;
                            }
                            
                            window.open(vrchatLink, '_blank', 'noopener,noreferrer');
                        } else {
                            console.warn("Could not calculate Daily VRChat day");
                        }
                    }
                }, true);
                
                function attachDailyImageHandlers(): void {
                    const dailyImages = document.querySelectorAll('img[src="images/daily_vrchat.webp"]');
                    dailyImages.forEach((img: Element) => {
                        (img as HTMLImageElement).style.cursor = 'pointer';
                        (img as HTMLImageElement).setAttribute('title', 'Click to join today\'s Daily VRChat event');
                    });
                }
                
                attachDailyImageHandlers();
                window.addEventListener('load', attachDailyImageHandlers);
                setTimeout(attachDailyImageHandlers, 500);

                return fetch(`${COMMUNITY_DATA_URL}?${CACHE_BUSTER}`, { cache: "no-store" }).then(handleResponseJson);
            })
            .then((communityData: unknown) => {
                  const cd = communityData as { community_groups?: Array<{
                    group_name?: string;
                    owner?: string;
                    tags?: string[];
                    icon_url?: string;
                    member_count?: number;
                    group_link?: string;
                    group_links?: string[];
                    status?: string;
                  }> };
                  if (!cd.community_groups) {
                      console.warn("No community_groups property found in the data!");
                  }

                 loadFishGroups(cd);
            })
            .catch((error: unknown) => {
                console.error("Fatal Error during initialization:", error);
                const errorMessage: string = error instanceof Error ? error.message : String(error);
                const errorMsg: string = `<i class="error-message">Error loading data: ${escapeHtml(errorMessage)}</i>`;
                const errorLi: string = `<li class="error-message"><i>Error loading data: ${escapeHtml(errorMessage)}</i></li>`;
                let isPrimaryError: boolean = error instanceof Error && error.message.includes("Primary data");
                let isCommunityError: boolean = error instanceof Error && error.message.includes("Community data");

                // Update placeholders with error messages based on which fetch failed (or both if general error)
                if (isPrimaryError || !isCommunityError) { // Show primary errors if primary failed OR if it's a general error
                    if(introElement) introElement.innerHTML = errorMsg;
                    if(principlesListElement) principlesListElement.innerHTML = errorLi;
                    if(principlesNoteElement) principlesNoteElement.textContent = '';
                    if(dailyInfoElement) dailyInfoElement.innerHTML = errorMsg;
                    if(dailyDescElement) dailyDescElement.innerHTML = errorMsg;
                    if(dailyRulesElement) dailyRulesElement.innerHTML = errorMsg;
                    if(dailyWarnElement) dailyWarnElement.innerHTML = errorMsg;
                    if(calendarGrid) calendarGrid.innerHTML = `<div class='error-message' style='grid-column: 1 / -1; text-align: center; padding: 20px;'>${errorMsg}</div>`;
                    if(monthYearDisplay) monthYearDisplay.textContent = "Error";
                    if(rosefishInfoElement) rosefishInfoElement.innerHTML = errorMsg;
                    if(rosefishVoteInfoElement) rosefishVoteInfoElement.innerHTML = errorMsg;
                    if(rosefishGuidelinesElement) rosefishGuidelinesElement.innerHTML = errorMsg;
                    if(rosefishMembersListElement) rosefishMembersListElement.innerHTML = errorLi;
                    if(luxuryMottoElement) luxuryMottoElement.innerHTML = errorMsg;
                    if(luxuryProductsListElement) luxuryProductsListElement.innerHTML = errorLi;
                    displayTimerErrorState(`Primary data fetch failed: ${errorMessage}`);
                }
                 if (isCommunityError || !isPrimaryError) { // Show community errors if community failed OR if it's a general error
                    if(verifiedInfoElement) verifiedInfoElement.innerHTML = errorMsg;
                    // Only show error for certifiedInfoElement if it's empty
                    if(certifiedInfoElement && certifiedInfoElement.innerHTML.trim() === '') {
                        certifiedInfoElement.innerHTML = errorMsg;
                    }
                    // Add known info error handling if needed: if (knownInfoElement) knownInfoElement.innerHTML = errorMsg;
                    if(verifiedListElement) verifiedListElement.innerHTML = errorLi;
                    if(certifiedListElement) certifiedListElement.innerHTML = errorLi;
                    if(registeredListElement) registeredListElement.innerHTML = errorLi; // Add registered list error
                    if(knownListElement) knownListElement.innerHTML = errorLi; // Add known list error

                    // Try to load community data from a local fallback file
                    fetch('data/communities.json')
                        .then((response: Response) => {
                            if (!response.ok) {
                                throw new Error(`HTTP error! status: ${response.status}`);
                            }
                            return response.json();
                        })
                        .then((data: unknown) => {
                            loadFishGroups(data as { community_groups?: Array<{
                                group_name?: string;
                                owner?: string;
                                tags?: string[];
                                icon_url?: string;
                                member_count?: number;
                                group_link?: string;
                                group_links?: string[];
                                status?: string;
                            }> });
                        })
                        .catch((fallbackError: unknown) => {
                            console.error("Error loading community data from local fallback:", fallbackError);
                        });
                 }
            });
    }

    // --- Background Image Preload and Lazy Loading ---
const PAGE_BG_IMAGES: Record<string, string> = {
    home: 'images/DVRC_BG.webp',
    daily: 'images/DVRC_BG.webp',
    rosefish: 'images/ROSE_FISH_BG.webp',
    fishcraft: 'images/FISH_CRAFT_BG.webp',
    support: 'images/SUPPORT_BG.webp',
    ratfishrace: 'images/RAT_FISH_RACE_BG.webp',
    communities: 'images/COMMUNITIES_BG.webp',
    aquarium: 'images/AQUARIUM_BG.webp'
};

// Preload all background images for caching
function preloadBackgroundImages(): void {
    Object.values(PAGE_BG_IMAGES).forEach((src: string) => {
        const img = new Image();
        img.src = src;
        img.loading = 'eager'; // force eager load for cache
    });
}

// Lazy load background image for current page
function lazyLoadBackground(page: string, bgDiv: HTMLElement): void {
    const bgUrl = PAGE_BG_IMAGES[page];
    if (!bgUrl) return;
    // Use a temporary image to lazy load
    const tempImg = new window.Image();
    tempImg.src = bgUrl;
    tempImg.loading = 'lazy';
    tempImg.onload = function(): void {
        bgDiv.style.backgroundImage = `url('${bgUrl}')`;
    };
    // Optionally, show a loading spinner or blur until loaded
}

// Call preload on DOMContentLoaded
preloadBackgroundImages();

    // --- Run Initialization ---
    initializePage();

}); // End DOMContentLoaded

(function() {
    // Set data-page attribute on <body> for per-page backgrounds
    const pageMap: Record<string, string> = {
        'index.html': 'home',
        '': 'home', // for root
        'leaderboard.html': 'leaderboard',
        'daily.html': 'daily',
        'communities.html': 'communities',
        'rosefish.html': 'rosefish',
        'support.html': 'support',
        'appeal.html': 'support',
        'ratfishrace.html': 'ratfishrace',
        'aquarium.html': 'aquarium',
        'soundboard.html': 'soundboard',
        'gallery.html': 'gallery'
        // Add more as needed
    };
    const path: string = window.location.pathname.split('/').pop() || '';
    const page: string = pageMap[path] || '';
    if (page) {
        document.body.setAttribute('data-page', page);
        const bgDiv = document.getElementById('page-background');
        let bgUrl = '';
        if (page === 'daily') {
            // Cycle through DVRC backgrounds every 6 seconds with crossfade and zoom-in
            const bgImages: string[] = [
                'images/DVRC_BG.webp',
                'images/DVRC_BG_1.webp',
                'images/DVRC_BG_2.webp',
                'images/DVRC_BG_3.webp',
                'images/DVRC_BG_4.webp',
                'images/DVRC_BG_5.webp'
            ];
            let idx = 0;
            let isFirst = true;
            function setBg(fade: boolean = true): void {
                if (bgDiv) {
                    if (fade && !isFirst) {
                        bgDiv.style.transition = 'opacity 1s ease-in-out';
                        bgDiv.style.opacity = '0';
                        setTimeout(() => {
                            bgDiv!.style.backgroundImage = `url('${bgImages[idx]}')`;
                            // Restart zoom-in animation
                            bgDiv!.style.animation = 'none';
                            void bgDiv!.offsetWidth; // force reflow
                            bgDiv!.style.animation = '';
                            bgDiv!.style.opacity = '1';
                        }, 500);
                    } else {
                        bgDiv.style.backgroundImage = `url('${bgImages[idx]}')`;
                        bgDiv.style.opacity = '1';
                        // Ensure animation is running
                        bgDiv.style.animation = '';
                    }
                } else {
                    const bgDivNew = document.createElement('div');
                    bgDivNew.id = 'page-background';
                    bgDivNew.style.backgroundImage = `url('${bgImages[idx]}')`;
                    bgDivNew.style.opacity = '1';
                    document.body.insertBefore(bgDivNew, document.body.firstChild);
                }
                isFirst = false;
            }
            setBg(false);
            setInterval(() => {
                idx = (idx + 1) % bgImages.length;
                setBg(true);
            }, 6000); // 6 seconds
        } else {
            if (page === 'home') bgUrl = 'images/HOME_BG.webp';
            else if (page === 'rosefish') bgUrl = 'images/ROSE_FISH_BG.webp';
            else if (page === 'fishcraft') bgUrl = 'images/FISH_CRAFT_BG.webp';
            else if (page === 'support') bgUrl = 'images/SUPPORT_BG.webp';
            else if (page === 'ratfishrace') bgUrl = 'images/RAT_FISH_RACE_BG.webp';
            else if (page === 'communities') bgUrl = 'images/COMMUNITIES_BG.webp';
            else if (page === 'aquarium') bgUrl = 'images/AQUARIUM_BG.webp';
            // Add more per-page backgrounds as needed
            if (bgDiv) {
                bgDiv.style.backgroundImage = bgUrl ? `url('${bgUrl}')` : '';
            } else {
                const bgDivNew = document.createElement('div');
                bgDivNew.id = 'page-background';
                if (bgUrl) {
                    bgDivNew.style.backgroundImage = `url('${bgUrl}')`;
                }
                document.body.insertBefore(bgDivNew, document.body.firstChild);
            }
        }
    }
})();
