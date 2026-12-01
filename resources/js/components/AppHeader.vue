<script lang="ts" setup>
import {Link, router, usePage} from '@inertiajs/vue3';
import {ChevronRight, Menu} from '@lucide/vue';
import {computed, onBeforeUnmount, onMounted, reactive, ref, watch,} from 'vue';

import AppLogo from '@/components/AppLogo.vue';
import Breadcrumbs from '@/components/Breadcrumbs.vue';
import UserMenuContent from '@/components/UserMenuContent.vue';

import {Avatar, AvatarFallback, AvatarImage} from '@/components/ui/avatar';
import {Button} from '@/components/ui/button';
import {Collapsible, CollapsibleContent, CollapsibleTrigger,} from '@/components/ui/collapsible';
import {DropdownMenu, DropdownMenuContent, DropdownMenuTrigger,} from '@/components/ui/dropdown-menu';
import {
    NavigationMenu,
    NavigationMenuContent,
    NavigationMenuItem,
    NavigationMenuLink,
    NavigationMenuList,
    NavigationMenuTrigger,
    navigationMenuTriggerStyle,
} from '@/components/ui/navigation-menu';
import {Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger,} from '@/components/ui/sheet';
import {Tooltip, TooltipContent, TooltipProvider, TooltipTrigger,} from '@/components/ui/tooltip';

import {useCurrentUrl} from '@/composables/useCurrentUrl';
import {getInitials} from '@/composables/useInitials';
import {useListingPreferenceNavigation} from '@/composables/useListingPreferenceNavigation';
import {getMainNavItems, rightNavItems} from '@/config/navigation';
import {toUrl} from '@/lib/utils';

import type {BreadcrumbItem, NavItem} from '@/types';
import {dashboard} from '@/routes';

type Props = {
    breadcrumbs?: BreadcrumbItem[];
};

const props = withDefaults(defineProps<Props>(), {
    breadcrumbs: () => [],
});

const page = usePage();
const auth = computed(() => page.props.auth);

const mainNavItems = computed(() =>
    getMainNavItems(page.props.auth?.user?.role),
);

const {isCurrentOrParentUrl} = useCurrentUrl();
const {getNavigationHref} = useListingPreferenceNavigation();

const activeItemStyles = 'bg-accent text-accent-foreground';

const hasChildren = (item: NavItem): boolean =>
    Boolean(item.items?.length);

const isItemActive = (item: NavItem): boolean => {
    if (item.href && isCurrentOrParentUrl(item.href)) {
        return true;
    }

    return item.items?.some(isItemActive) ?? false;
};

/*
|--------------------------------------------------------------------------
| Responsive Desktop Breakpoint
|--------------------------------------------------------------------------
*/

const DESKTOP_BREAKPOINT = '(min-width: 1024px)';

const isDesktopViewport = ref(false);

let desktopMediaQuery: MediaQueryList | undefined;

const updateDesktopViewport = (
    event: MediaQueryListEvent | MediaQueryList,
): void => {
    isDesktopViewport.value = event.matches;

    if (!event.matches) {
        clearPendingSubmenuShortcut();
    }
};

/*
|--------------------------------------------------------------------------
| Desktop Navigation Shortcuts
|--------------------------------------------------------------------------
|
| Alt + Shift + 1-9:
|   Navigate to a direct item or open a navigation group.
|
| After opening a group:
|   Press 1-9 within two seconds to navigate to a child item.
|
| Shortcuts and their visual hints are desktop-only.
|
*/

const MAX_NAVIGATION_SHORTCUTS = 9;
const SUBMENU_SHORTCUT_TIMEOUT = 2000;

const pendingSubmenuIndex = ref<number | null>(null);

let submenuShortcutTimer: ReturnType<typeof setTimeout> | undefined;

const getNavigationShortcut = (index: number): string | null =>
    index >= 0 && index < MAX_NAVIGATION_SHORTCUTS
        ? String(index + 1)
        : null;

const getNavigationShortcutLabel = (index: number): string | undefined => {
    if (!isDesktopViewport.value) {
        return undefined;
    }

    const number = getNavigationShortcut(index);

    return number ? `Alt + Shift + ${number}` : undefined;
};

const clearPendingSubmenuShortcut = (): void => {
    if (submenuShortcutTimer !== undefined) {
        clearTimeout(submenuShortcutTimer);
        submenuShortcutTimer = undefined;
    }

    pendingSubmenuIndex.value = null;
};

const startPendingSubmenuShortcut = (index: number): void => {
    clearPendingSubmenuShortcut();

    pendingSubmenuIndex.value = index;

    submenuShortcutTimer = setTimeout(() => {
        clearPendingSubmenuShortcut();
    }, SUBMENU_SHORTCUT_TIMEOUT);
};

const getDesktopNavigationTrigger = (
    index: number,
): HTMLElement | null =>
    document.querySelector<HTMLElement>(
        `[data-navigation-shortcut-index="${index}"]`,
    );

const navigateToSubmenu = (
    mainItem: NavItem,
    submenuIndex: number,
): boolean => {
    const submenuItem = mainItem.items?.[submenuIndex];

    if (!submenuItem?.href) {
        return false;
    }

    const pendingIndex = pendingSubmenuIndex.value;

    if (pendingIndex !== null) {
        const trigger = getDesktopNavigationTrigger(pendingIndex);

        if (trigger?.getAttribute('aria-expanded') === 'true') {
            trigger.click();
        }

        trigger?.blur();
    }

    clearPendingSubmenuShortcut();

    router.visit(getNavigationHref(submenuItem.href));

    return true;
};

const handleNavigationShortcut = (event: KeyboardEvent): void => {
    if (
        !isDesktopViewport.value ||
        event.defaultPrevented ||
        event.repeat ||
        event.isComposing
    ) {
        return;
    }

    /*
     * Second step:
     * Navigate to a child item after opening a navigation group.
     */
    if (pendingSubmenuIndex.value !== null) {
        if (
            !event.altKey &&
            !event.shiftKey &&
            !event.ctrlKey &&
            !event.metaKey
        ) {
            const numberMatch = /^Digit([1-9])$/.exec(event.code);

            if (numberMatch) {
                const mainItem =
                    mainNavItems.value[pendingSubmenuIndex.value];

                if (mainItem && hasChildren(mainItem)) {
                    const submenuIndex = Number(numberMatch[1]) - 1;

                    if (navigateToSubmenu(mainItem, submenuIndex)) {
                        event.preventDefault();
                        event.stopPropagation();
                    }
                }

                clearPendingSubmenuShortcut();
                return;
            }

            if (event.key === 'Escape') {
                clearPendingSubmenuShortcut();
                return;
            }
        }

        // Preserve native menu navigation for arrows, Enter and Tab.
        clearPendingSubmenuShortcut();
    }

    /*
     * First step:
     * Open a group or navigate to a direct item.
     */
    if (
        !event.altKey ||
        !event.shiftKey ||
        event.ctrlKey ||
        event.metaKey
    ) {
        return;
    }

    const numberMatch = /^Digit([1-9])$/.exec(event.code);

    if (!numberMatch) {
        return;
    }

    const index = Number(numberMatch[1]) - 1;
    const item = mainNavItems.value[index];

    if (!item) {
        return;
    }

    event.preventDefault();
    event.stopPropagation();

    if (!hasChildren(item)) {
        clearPendingSubmenuShortcut();

        if (item.href) {
            router.visit(getNavigationHref(item.href));
        }

        return;
    }

    startPendingSubmenuShortcut(index);

    const trigger = getDesktopNavigationTrigger(index);

    if (!trigger) {
        return;
    }

    trigger.focus();

    if (trigger.getAttribute('aria-expanded') !== 'true') {
        trigger.click();
    }
};

/*
|--------------------------------------------------------------------------
| Mobile Navigation
|--------------------------------------------------------------------------
*/

const mobileMenuState = ref(false);
const mobileOpenGroups = reactive<Record<string, boolean>>({});

const isMobileGroupOpen = (item: NavItem): boolean =>
    mobileOpenGroups[item.title] ?? false;

const setMobileGroupOpen = (item: NavItem, open: boolean): void => {
    mobileOpenGroups[item.title] = open;
};

const syncMobileGroups = (): void => {
    mainNavItems.value.forEach((item) => {
        if (hasChildren(item) && isItemActive(item)) {
            mobileOpenGroups[item.title] = true;
        }
    });
};

const closeMobileMenu = (): void => {
    mobileMenuState.value = false;
};

watch(
    () => page.url,
    () => {
        syncMobileGroups();
        closeMobileMenu();
        clearPendingSubmenuShortcut();
    },
    {immediate: true},
);

onMounted(() => {
    desktopMediaQuery = window.matchMedia(DESKTOP_BREAKPOINT);

    updateDesktopViewport(desktopMediaQuery);

    desktopMediaQuery.addEventListener(
        'change',
        updateDesktopViewport,
    );

    window.addEventListener('keydown', handleNavigationShortcut);
});

onBeforeUnmount(() => {
    desktopMediaQuery?.removeEventListener(
        'change',
        updateDesktopViewport,
    );

    window.removeEventListener('keydown', handleNavigationShortcut);

    clearPendingSubmenuShortcut();
});
</script>

<template>
    <header
        class="sticky top-0 z-40 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80"
    >
        <div
            class="mx-auto flex h-16 w-full min-w-0 items-center gap-2 px-3 sm:px-4 md:px-6 md:max-w-7xl"
        >
            <!-- Mobile / Tablet Navigation -->
            <div class="shrink-0 lg:hidden">
                <Sheet v-model:open="mobileMenuState">
                    <SheetTrigger as-child>
                        <Button
                            aria-label="Open navigation menu"
                            class="size-10 rounded-xl"
                            size="icon"
                            variant="ghost"
                        >
                            <Menu aria-hidden="true" class="size-5" />
                        </Button>
                    </SheetTrigger>

                    <SheetContent
                        class="flex h-dvh w-[min(88vw,360px)] flex-col gap-0 overflow-hidden border-r border-border p-0"
                        side="left"
                    >
                        <!-- Mobile Navigation Header -->
                        <SheetHeader
                            class="flex h-16 shrink-0 flex-row items-center justify-start border-b border-border px-5 py-0 text-left"
                        >
                            <SheetTitle class="sr-only">
                                Navigation menu
                            </SheetTitle>

                            <AppLogo />
                        </SheetHeader>

                        <!-- Scrollable Navigation -->
                        <div class="flex min-h-0 flex-1 flex-col">
                            <nav
                                aria-label="Mobile navigation"
                                class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4"
                            >
                                <p
                                    class="mb-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground"
                                >
                                    Menu
                                </p>

                                <div class="space-y-1">
                                    <template
                                        v-for="item in mainNavItems"
                                        :key="item.title"
                                    >
                                        <!-- Direct Navigation Item -->
                                        <Link
                                            v-if="
                                                !hasChildren(item) && item.href
                                            "
                                            :class="[
                                                'flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                                                isItemActive(item)
                                                    ? activeItemStyles
                                                    : 'text-foreground hover:bg-accent',
                                            ]"
                                            :href="
                                                getNavigationHref(item.href)
                                            "
                                            @click="closeMobileMenu"
                                        >
                                            <component
                                                :is="item.icon"
                                                v-if="item.icon"
                                                aria-hidden="true"
                                                class="size-5 shrink-0"
                                            />

                                            <span class="min-w-0 flex-1">
                                                {{ item.title }}
                                            </span>

                                            <span
                                                v-if="isItemActive(item)"
                                                aria-hidden="true"
                                                class="size-1.5 shrink-0 rounded-full bg-primary"
                                            />
                                        </Link>

                                        <!-- Navigation Group -->
                                        <Collapsible
                                            v-else
                                            :open="isMobileGroupOpen(item)"
                                            class="group/mobile-collapsible"
                                            @update:open="
                                                (open) =>
                                                    setMobileGroupOpen(
                                                        item,
                                                        open,
                                                    )
                                            "
                                        >
                                            <CollapsibleTrigger as-child>
                                                <button
                                                    :class="[
                                                        'flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-colors',
                                                        isItemActive(item)
                                                            ? activeItemStyles
                                                            : 'text-foreground hover:bg-accent',
                                                    ]"
                                                    type="button"
                                                >
                                                    <component
                                                        :is="item.icon"
                                                        v-if="item.icon"
                                                        aria-hidden="true"
                                                        class="size-5 shrink-0"
                                                    />

                                                    <span class="min-w-0 flex-1">
                                                        {{ item.title }}
                                                    </span>

                                                    <ChevronRight
                                                        aria-hidden="true"
                                                        class="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-data-[state=open]/mobile-collapsible:rotate-90"
                                                    />
                                                </button>
                                            </CollapsibleTrigger>

                                            <CollapsibleContent>
                                                <div
                                                    class="ml-5 mt-1 space-y-1 border-l border-border py-1 pl-3"
                                                >
                                                    <Link
                                                        v-for="subItem in item.items"
                                                        :key="subItem.title"
                                                        :class="[
                                                            'flex min-h-10 items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
                                                            isItemActive(subItem)
                                                                ? 'bg-accent font-medium text-accent-foreground'
                                                                : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                                                        ]"
                                                        :href="
                                                            subItem.href
                                                                ? getNavigationHref(
                                                                      subItem.href,
                                                                  )
                                                                : '#'
                                                        "
                                                        @click="closeMobileMenu"
                                                    >
                                                        <component
                                                            :is="subItem.icon"
                                                            v-if="subItem.icon"
                                                            aria-hidden="true"
                                                            class="size-4 shrink-0"
                                                        />

                                                        <span class="min-w-0 flex-1">
                                                            {{ subItem.title }}
                                                        </span>

                                                        <span
                                                            v-if="
                                                                isItemActive(
                                                                    subItem,
                                                                )
                                                            "
                                                            aria-hidden="true"
                                                            class="size-1.5 shrink-0 rounded-full bg-primary"
                                                        />
                                                    </Link>
                                                </div>
                                            </CollapsibleContent>
                                        </Collapsible>
                                    </template>
                                </div>
                            </nav>

                            <!-- External Links -->
                            <div
                                v-if="rightNavItems.length"
                                class="shrink-0 border-t border-border bg-muted/20 px-3 py-4"
                            >
                                <p
                                    class="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground"
                                >
                                    Quick links
                                </p>

                                <div class="space-y-1">
                                    <a
                                        v-for="item in rightNavItems"
                                        :key="item.title"
                                        :href="toUrl(item.href)"
                                        class="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-accent"
                                        rel="noopener noreferrer"
                                        target="_blank"
                                    >
                                        <component
                                            :is="item.icon"
                                            v-if="item.icon"
                                            aria-hidden="true"
                                            class="size-5 shrink-0 text-muted-foreground"
                                        />

                                        <span class="min-w-0 flex-1">
                                            {{ item.title }}
                                        </span>
                                    </a>
                                </div>
                            </div>
                        </div>
                    </SheetContent>
                </Sheet>
            </div>

            <!-- Logo -->
            <Link
                :href="dashboard()"
                aria-label="Go to dashboard"
                class="flex shrink-0 items-center"
            >
                <AppLogo />
            </Link>

            <!-- Desktop Navigation -->
            <div class="hidden h-full min-w-0 flex-1 lg:flex">
                <NavigationMenu
                    class="ml-5 flex h-full items-stretch xl:ml-8"
                >
                    <NavigationMenuList
                        class="flex h-full items-stretch gap-1"
                    >
                        <NavigationMenuItem
                            v-for="(item, index) in mainNavItems"
                            :key="item.title"
                            class="relative flex h-full shrink-0 items-center"
                        >
                            <!-- Direct Navigation -->
                            <Link
                                v-if="!hasChildren(item) && item.href"
                                :class="[
                                    navigationMenuTriggerStyle(),
                                    isItemActive(item)
                                        ? activeItemStyles
                                        : '',
                                    'relative h-9 cursor-pointer gap-2 rounded-lg px-3 text-sm',
                                ]"
                                :href="getNavigationHref(item.href)"
                                :title="
                                    getNavigationShortcutLabel(index)
                                "
                            >
                                <component
                                    :is="item.icon"
                                    v-if="item.icon"
                                    aria-hidden="true"
                                    class="size-4 shrink-0"
                                />

                                <span>{{ item.title }}</span>

                                <kbd
                                    v-if="
                                        isDesktopViewport &&
                                        getNavigationShortcut(index)
                                    "
                                    class="rounded border border-border/70 bg-background/50 px-1.5 py-0.5 font-mono text-[10px] leading-none text-muted-foreground"
                                >
                                    {{ getNavigationShortcut(index) }}
                                </kbd>

                                <span
                                    v-if="isItemActive(item)"
                                    aria-hidden="true"
                                    class="absolute inset-x-2 -bottom-[13px] h-0.5 rounded-full bg-primary"
                                />
                            </Link>

                            <!-- Navigation Group -->
                            <template v-else>
                                <NavigationMenuTrigger
                                    :data-navigation-shortcut-index="index"
                                    :class="[
                                        navigationMenuTriggerStyle(),
                                        isItemActive(item)
                                            ? activeItemStyles
                                            : '',
                                        'h-9 cursor-pointer gap-2 rounded-lg px-3 text-sm',
                                    ]"
                                    :title="
                                        getNavigationShortcutLabel(index)
                                    "
                                >
                                    <component
                                        :is="item.icon"
                                        v-if="item.icon"
                                        aria-hidden="true"
                                        class="size-4 shrink-0"
                                    />

                                    <span>{{ item.title }}</span>

                                    <kbd
                                        v-if="
                                            isDesktopViewport &&
                                            getNavigationShortcut(index)
                                        "
                                        class="rounded border border-border/70 bg-background/50 px-1.5 py-0.5 font-mono text-[10px] leading-none text-muted-foreground"
                                    >
                                        {{ getNavigationShortcut(index) }}
                                    </kbd>
                                </NavigationMenuTrigger>

                                <NavigationMenuContent>
                                    <ul class="grid min-w-[210px] gap-1 p-1.5">
                                        <li
                                            v-for="(
                                                subItem, subIndex
                                            ) in item.items"
                                            :key="subItem.title"
                                        >
                                            <NavigationMenuLink
                                                :active="
                                                    isItemActive(subItem)
                                                "
                                                as-child
                                            >
                                                <Link
                                                    :href="
                                                        subItem.href
                                                            ? getNavigationHref(
                                                                  subItem.href,
                                                              )
                                                            : '#'
                                                    "
                                                    class="flex min-h-10 flex-row flex-nowrap items-center gap-3 rounded-lg px-3 py-2 transition-colors"
                                                >
                                                    <component
                                                        :is="subItem.icon"
                                                        v-if="subItem.icon"
                                                        aria-hidden="true"
                                                        class="size-4 shrink-0 text-muted-foreground"
                                                    />

                                                    <span
                                                        class="min-w-0 flex-1 text-sm font-medium whitespace-nowrap"
                                                    >
                                                        {{ subItem.title }}
                                                    </span>

                                                    <kbd
                                                        v-if="
                                                            isDesktopViewport &&
                                                            pendingSubmenuIndex ===
                                                                index
                                                        "
                                                        class="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] leading-none text-muted-foreground"
                                                    >
                                                        {{ subIndex + 1 }}
                                                    </kbd>
                                                </Link>
                                            </NavigationMenuLink>
                                        </li>
                                    </ul>
                                </NavigationMenuContent>

                                <span
                                    v-if="isItemActive(item)"
                                    aria-hidden="true"
                                    class="absolute inset-x-2 -bottom-[13px] h-0.5 rounded-full bg-primary"
                                />
                            </template>
                        </NavigationMenuItem>
                    </NavigationMenuList>
                </NavigationMenu>
            </div>

            <!-- Right Side -->
            <div class="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
                <!-- Desktop External Links -->
                <div
                    v-if="rightNavItems.length"
                    class="hidden items-center gap-1 lg:flex"
                >
                    <template
                        v-for="item in rightNavItems"
                        :key="item.title"
                    >
                        <TooltipProvider :delay-duration="200">
                            <Tooltip>
                                <TooltipTrigger as-child>
                                    <Button
                                        as-child
                                        class="size-9 rounded-lg"
                                        size="icon"
                                        variant="ghost"
                                    >
                                        <a
                                            :href="toUrl(item.href)"
                                            :aria-label="item.title"
                                            rel="noopener noreferrer"
                                            target="_blank"
                                        >
                                            <component
                                                :is="item.icon"
                                                aria-hidden="true"
                                                class="size-5 text-muted-foreground transition-colors group-hover:text-foreground"
                                            />
                                        </a>
                                    </Button>
                                </TooltipTrigger>

                                <TooltipContent>
                                    <p>{{ item.title }}</p>
                                </TooltipContent>
                            </Tooltip>
                        </TooltipProvider>
                    </template>
                </div>

                <!-- User Menu -->
                <DropdownMenu>
                    <DropdownMenuTrigger as-child>
                        <Button
                            aria-label="Open user menu"
                            class="size-10 rounded-full p-1"
                            size="icon"
                            variant="ghost"
                        >
                            <Avatar class="size-8 overflow-hidden rounded-full">
                                <AvatarImage
                                    v-if="auth.user?.avatar"
                                    :alt="auth.user?.name"
                                    :src="auth.user.avatar"
                                />

                                <AvatarFallback
                                    class="rounded-full bg-muted font-semibold text-foreground"
                                >
                                    {{ getInitials(auth.user?.name) }}
                                </AvatarFallback>
                            </Avatar>
                        </Button>
                    </DropdownMenuTrigger>

                    <DropdownMenuContent
                        align="end"
                        class="w-60"
                        :side-offset="8"
                    >
                        <UserMenuContent :user="auth.user" />
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </div>
    </header>

    <!-- Breadcrumbs -->
    <div
        v-if="props.breadcrumbs.length"
        class="w-full border-b border-border/70 bg-background"
    >
        <div
            class="mx-auto flex h-11 w-full min-w-0 items-center overflow-x-auto px-4 text-muted-foreground md:px-6 md:max-w-7xl"
        >
            <Breadcrumbs :breadcrumbs="props.breadcrumbs" />
        </div>
    </div>
</template>
