import {computed, onBeforeUnmount, onMounted, ref} from 'vue';

type ResponsiveBreakpoint = 'mobile' | 'tablet' | 'desktop';

type ResponsiveOptions = {
    desktop?: number;
    tablet?: number;
};

export function useResponsive(options: ResponsiveOptions = {}) {
    const desktopBreakpoint = options.desktop ?? 1024;
    const tabletBreakpoint = options.tablet ?? 768;

    const width = ref(0);

    const isMobile = computed(() => width.value < tabletBreakpoint);

    const isTablet = computed(
        () =>
            width.value >= tabletBreakpoint &&
            width.value < desktopBreakpoint,
    );

    const isDesktop = computed(
        () => width.value >= desktopBreakpoint,
    );

    const isMobileOrTablet = computed(() => !isDesktop.value);
    const isTabletOrDesktop = computed(() => !isMobile.value);

    const updateWidth = () => {
        width.value = window.innerWidth;
    };

    function showOn(...breakpoints: ResponsiveBreakpoint[]) {
        return computed(() => {
            if (width.value === 0) return false;

            return breakpoints.some(
                (breakpoint) =>
                    breakpoint === 'mobile'
                        ? isMobile.value
                        : breakpoint === 'tablet'
                            ? isTablet.value
                            : isDesktop.value,
            );
        });
    }

    onMounted(() => {
        updateWidth();
        window.addEventListener('resize', updateWidth, {passive: true});
    });

    onBeforeUnmount(() => {
        window.removeEventListener('resize', updateWidth);
    });

    return {
        width: computed(() => width.value),
        isMobile,
        isTablet,
        isDesktop,
        isMobileOrTablet,
        isTabletOrDesktop,
        showOn,
    };
}
