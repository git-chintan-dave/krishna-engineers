import {Link} from '@inertiajs/vue3';
import {CheckCircle2, Download, Eye, Pencil, QrCode, RefreshCw, Trash2,} from '@lucide/vue';
import {type Component, h, onBeforeUnmount, onMounted, ref, type VNode} from 'vue';

import {Tooltip, TooltipContent, TooltipProvider, TooltipTrigger} from '@/components/ui/tooltip';
import ActionsDropdown from '@/components/table/ActionsDropdown.vue';
import {executeConfirm} from '@/directives/confirm';
import {COLUMN_DEFAULTS} from '@/table/constants/columns';
import type {ColumnPin} from '@/table/helpers/createColumn';

/*
|--------------------------------------------------------------------------
| Types
|--------------------------------------------------------------------------
*/

type ActionsColumnOptions<TData = unknown> = {
    editUrl: (uuid: string) => string;
    resourceName: string;
    handleDelete: (uuid: string) => void | Promise<void>;

    detailsUrl?: (uuid: string) => string;
    exportUrl?: (uuid: string) => string;
    markAsPaidUrl?: (uuid: string) => string;
    regenerateUrl?: (uuid: string) => string;

    handleMarkAsPaid?: (uuid: string) => void | Promise<void>;
    handleRegenerate?: (uuid: string) => void | Promise<void>;
    handleQr?: (uuid: string) => void | Promise<void>;

    showDelete?: (row: TData) => boolean;
    showEdit?: (row: TData) => boolean;
    showExport?: (row: TData) => boolean;
    showMarkAsPaid?: (row: TData) => boolean;
    showRegenerate?: (row: TData) => boolean;
    showQr?: (row: TData) => boolean;

    size?: number;
    minSize?: number;
    maxSize?: number;
    pin?: ColumnPin;
};

type ConfirmationOptions = {
    title: string;
    description: string;
    confirmText: string;
};

type SecondaryAction = {
    key: string;
    label: string;
    icon: Component;
    confirmation: ConfirmationOptions;
    action: () => void | Promise<void>;
};

type ActionRecord = {
    uuid: string;
    name?: string;
    user?: {
        name?: string;
    };
};

/*
|--------------------------------------------------------------------------
| Constants
|--------------------------------------------------------------------------
*/

const ICON_CLASS = 'size-3';

const DESKTOP_BREAKPOINT = '(min-width: 768px)';

const ACTION_STYLES = {
    view: [
        'bg-slate-50 text-slate-600',
        'hover:bg-slate-100 hover:text-slate-700',
        'dark:bg-slate-950/40 dark:text-slate-400',
        'dark:hover:bg-slate-950/60 dark:hover:text-slate-300',
    ],

    edit: [
        'bg-blue-50 text-blue-600',
        'hover:bg-blue-100 hover:text-blue-700',
        'dark:bg-blue-950/40 dark:text-blue-400',
        'dark:hover:bg-blue-950/60 dark:hover:text-blue-300',
    ],

    export: [
        'bg-emerald-50 text-emerald-600',
        'hover:bg-emerald-100 hover:text-emerald-700',
        'dark:bg-emerald-950/40 dark:text-emerald-400',
        'dark:hover:bg-emerald-950/60 dark:hover:text-emerald-300',
    ],

    delete: [
        'bg-red-50 text-red-600',
        'hover:bg-red-100 hover:text-red-700',
        'dark:bg-red-950/40 dark:text-red-400',
        'dark:hover:bg-red-950/60 dark:hover:text-red-300',
    ],
};

/*
|--------------------------------------------------------------------------
| Desktop Media Query
|--------------------------------------------------------------------------
*/

function useDesktopMediaQuery() {
    const isDesktop = ref(false);

    let mediaQuery: MediaQueryList | undefined;

    const update = (event?: MediaQueryListEvent) => {
        isDesktop.value = event?.matches
            ?? mediaQuery?.matches
            ?? false;
    };

    onMounted(() => {
        mediaQuery = window.matchMedia(DESKTOP_BREAKPOINT);

        update();

        mediaQuery.addEventListener('change', update);
    });

    onBeforeUnmount(() => {
        mediaQuery?.removeEventListener('change', update);
    });

    return isDesktop;
}

/*
|--------------------------------------------------------------------------
| Helpers
|--------------------------------------------------------------------------
*/

function withTooltip(
    content: VNode,
    label: string,
): VNode {
    return h(
        Tooltip,
        {},
        {
            default: () => [
                h(
                    TooltipTrigger,
                    {
                        asChild: true,
                    },
                    {
                        default: () => content,
                    },
                ),

                h(
                    TooltipContent,
                    {},
                    {
                        default: () => label,
                    },
                ),
            ],
        },
    );
}

function createIconButton(
    icon: Component,
    label: string,
    colorClass: string[],
    isDesktop: boolean,
    options: {
        href?: string;
        download?: boolean;
        disabled?: boolean;
        onClick?: () => void | Promise<void>;
    } = {},
): VNode {
    const content = h(icon, {
        class: ICON_CLASS,
        'aria-hidden': 'true',
    });

    const classes = [
        'inline-flex size-6 shrink-0 items-center justify-center rounded-md',
        ...colorClass,
    ];

    let button: VNode;

    if (options.href && options.download) {
        button = h(
            'a',
            {
                href: options.href,
                'aria-label': label,
                title: label,
                class: classes,
            },
            [content],
        );
    } else if (options.href) {
        button = h(
            Link,
            {
                href: options.href,
                'aria-label': label,
                class: classes,
            },
            {
                default: () => content,
            },
        );
    } else {
        button = h(
            'button',
            {
                type: 'button',
                disabled: options.disabled,
                'aria-label': label,
                class: classes,
                onClick: (event: MouseEvent) => {
                    event.stopPropagation();

                    if (!options.disabled) {
                        void options.onClick?.();
                    }
                },
            },
            [content],
        );
    }

    // Never render tooltips on mobile or for disabled buttons.
    if (!isDesktop || options.disabled) {
        return button;
    }

    return withTooltip(button, label);
}

/*
|--------------------------------------------------------------------------
| Column
|--------------------------------------------------------------------------
*/

export const createActionsColumn = <TData = unknown>({
                                                         editUrl,
                                                         detailsUrl,
                                                         exportUrl,
                                                         markAsPaidUrl,
                                                         regenerateUrl,
                                                         resourceName,
                                                         handleDelete,
                                                         handleMarkAsPaid,
                                                         handleRegenerate,
                                                         handleQr,
                                                         showDelete,
                                                         showEdit,
                                                         showExport,
                                                         showMarkAsPaid,
                                                         showRegenerate,
                                                         showQr,
                                                         size = COLUMN_DEFAULTS.actions.size,
                                                         minSize = COLUMN_DEFAULTS.actions.minSize,
                                                         maxSize = COLUMN_DEFAULTS.actions.maxSize,
                                                         pin,
                                                     }: ActionsColumnOptions<TData>) => {
    const isDesktop = useDesktopMediaQuery();

    const hasMarkAsPaid = Boolean(
        markAsPaidUrl && handleMarkAsPaid,
    );

    const hasRegenerate = Boolean(
        regenerateUrl && handleRegenerate,
    );

    return {
        id: 'actions',
        header: COLUMN_DEFAULTS.actions.header,
        size,
        minSize,
        maxSize,

        meta: {
            align: 'center' as const,
            ...(pin ? {pin} : {}),
        },

        enableSorting: false,

        cell: ({
                   row,
               }: {
            row: {
                original: TData;
            };
        }) => {
            const record = row.original as TData & ActionRecord;
            const {uuid} = record;

            const canEdit = showEdit?.(record) ?? true;
            const canDelete = showDelete?.(record) ?? true;

            const canExport =
                Boolean(exportUrl) &&
                (showExport?.(record) ?? true);

            const canMarkAsPaid =
                hasMarkAsPaid &&
                (showMarkAsPaid?.(record) ?? true);

            const canRegenerate =
                hasRegenerate &&
                (showRegenerate?.(record) ?? true);

            const canShowQr =
                Boolean(handleQr) &&
                (showQr?.(record) ?? true);

            const primaryActions: VNode[] = [];

            // View action.
            if (detailsUrl) {
                primaryActions.push(
                    createIconButton(
                        Eye,
                        'View',
                        ACTION_STYLES.view,
                        isDesktop.value,
                        {
                            href: detailsUrl(uuid),
                        },
                    ),
                );
            }

            // Edit action.
            if (canEdit) {
                primaryActions.push(
                    createIconButton(
                        Pencil,
                        'Edit',
                        ACTION_STYLES.edit,
                        isDesktop.value,
                        {
                            href: editUrl(uuid),
                        },
                    ),
                );
            }

            // QR action.
            if (canShowQr && handleQr) {
                primaryActions.push(
                    createIconButton(
                        QrCode,
                        'Show QR Code',
                        ACTION_STYLES.view,
                        isDesktop.value,
                        {
                            onClick: () => handleQr(uuid),
                        },
                    ),
                );
            }

            // Export action.
            if (canExport && exportUrl) {
                primaryActions.push(
                    createIconButton(
                        Download,
                        'Export',
                        ACTION_STYLES.export,
                        isDesktop.value,
                        {
                            href: exportUrl(uuid),
                            download: true,
                        },
                    ),
                );
            }

            // Delete action.
            if (canDelete) {
                primaryActions.push(
                    createIconButton(
                        Trash2,
                        'Delete',
                        ACTION_STYLES.delete,
                        isDesktop.value,
                        {
                            disabled: !canDelete,

                            onClick: canDelete
                                ? async () => {
                                    await executeConfirm({
                                        action: () => handleDelete(uuid),
                                        options: {
                                            title: `Delete ${resourceName}?`,
                                            description:
                                                'This action cannot be undone. The selected record will be permanently deleted.',
                                            confirmText: 'Delete',
                                        },
                                    });
                                }
                                : undefined,
                        },
                    ),
                );
            }

            // Secondary actions.
            const secondaryActions: SecondaryAction[] = [];

            if (canRegenerate && handleRegenerate) {
                secondaryActions.push({
                    key: 'regenerate',
                    label: 'Regenerate',
                    icon: RefreshCw,

                    confirmation: {
                        title: `Regenerate ${resourceName}?`,
                        description:
                            `This will recalculate and update the existing ${resourceName}. ` +
                            'This action is only available for unpaid records.',
                        confirmText: 'Regenerate',
                    },

                    action: () => handleRegenerate(uuid),
                });
            }

            if (canMarkAsPaid && handleMarkAsPaid) {
                secondaryActions.push({
                    key: 'mark-as-paid',
                    label: 'Mark as Paid',
                    icon: CheckCircle2,

                    confirmation: {
                        title: `Mark ${resourceName} as paid?`,
                        description:
                            `This will mark the ${resourceName} as paid. ` +
                            'Paid records cannot be edited.',
                        confirmText: 'Mark as Paid',
                    },

                    action: () => handleMarkAsPaid(uuid),
                });
            }

            if (secondaryActions.length > 0) {
                if (primaryActions.length > 0) {
                    primaryActions.push(
                        h('span', {
                            class: 'mx-0.5 h-5 w-px shrink-0 bg-border',
                            'aria-hidden': 'true',
                        }),
                    );
                }

                primaryActions.push(
                    h(ActionsDropdown, {
                        name:
                            record.name ??
                            record.user?.name ??
                            'record',

                        actions: secondaryActions,
                    }),
                );
            }

            const actionContainer = h(
                'div',
                {
                    class: [
                        'flex h-8 min-h-8 items-center justify-center',
                        'gap-1 whitespace-nowrap',
                    ],
                },
                primaryActions,
            );

            // TooltipProvider is only mounted on desktop.
            return isDesktop.value
                ? h(
                    TooltipProvider,
                    {},
                    {
                        default: () => actionContainer,
                    },
                )
                : actionContainer;
        },
    };
};
