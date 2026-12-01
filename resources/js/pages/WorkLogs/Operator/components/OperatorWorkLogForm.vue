<script lang="ts" setup>
import type {InertiaForm} from '@inertiajs/vue3';
import {
    AlertCircle,
    CalendarDays,
    Clock3,
    Cog,
    Hash,
    Image as ImageIcon,
    MessageSquare,
    Settings2,
    User,
    Wrench,
    X,
} from '@lucide/vue';
import {computed, onMounted, onUnmounted, ref, watch} from 'vue';

import AppInput from '@/components/common/AppInput.vue';
import AppField from '@/components/form/AppField.vue';
import FormActions from '@/components/form/FormActions.vue';
import FormSection from '@/components/form/FormSection.vue';
import {Alert, AlertDescription, AlertTitle,} from '@/components/ui/alert';

import AppEmployeeSelect from '@/components/selects/AppEmployeeSelect.vue';
import AppMachineSelect from '@/components/selects/AppMachineSelect.vue';
import AppPartSelect from '@/components/selects/AppPartSelect.vue';
import AppSetupSelect from '@/components/selects/AppSetupSelect.vue';
import AppUserShiftSelect from '@/components/selects/AppUserShiftSelect.vue';

import {useZodFormValidation} from '@/composables/useZodFormValidation';
import {operatorWorkLogPage} from '@/config/operatorWorkLogs';
import {operatorWorkLogSchema} from '@/schemas/operatorWorkLogSchema';

import type {SelectOption} from '@/types/common';
import type {OperatorWorkLogFormData, OperatorWorkLogPartSetupOption,} from '@/types/operatorWorkLog';

/*
|--------------------------------------------------------------------------
| Types
|--------------------------------------------------------------------------
*/

type LastReport = {
    shift: string | null;
    machine_id: number;
    part_id: number;
    setup_id: number;
};

type ImageSelectOption = SelectOption<number> & {
    image: string | null;
};

type ImagePreview = {
    title: string;
    image: string;
};

type ToastMessage = {
    type: string;
    message: string;
};

/*
|--------------------------------------------------------------------------
| Props
|--------------------------------------------------------------------------
*/

const props = withDefaults(
    defineProps<{
        form: InertiaForm<OperatorWorkLogFormData>;
        errors?: Partial<Record<keyof OperatorWorkLogFormData, string>>;
        toast?: ToastMessage | null;
        processing?: boolean;
        submitLabel?: string;
        isCreate: boolean;
        partSetups: OperatorWorkLogPartSetupOption[];
        currentUserId: number;
        canSelectOperator: boolean;
        lastReports: Record<string, LastReport>;
    }>(),
    {
        errors: () => ({}),
        toast: null,
        processing: false,
        submitLabel: 'Save Work Log',
    },
);

/*
|--------------------------------------------------------------------------
| Emits
|--------------------------------------------------------------------------
*/

const emit = defineEmits<{
    submit: [];
    cancel: [];
}>();

/*
|--------------------------------------------------------------------------
| Selected Part & Setup
|--------------------------------------------------------------------------
*/

const selectedPart = ref<ImageSelectOption | null>(null);
const selectedSetup = ref<ImageSelectOption | null>(null);

const handleSelectedPart = (
    part: ImageSelectOption | null,
): void => {
    selectedPart.value = part;
};

const handleSelectedSetup = (
    setup: ImageSelectOption | null,
): void => {
    selectedSetup.value = setup;
};

/*
|--------------------------------------------------------------------------
| Image Preview
|--------------------------------------------------------------------------
*/

const activeImage = ref<ImagePreview | null>(null);

const openImagePreview = (
    title: string,
    image: string | null | undefined,
): void => {
    if (!image) {
        return;
    }

    activeImage.value = {
        title,
        image,
    };
};

const closeImagePreview = (): void => {
    activeImage.value = null;
};

const handleImagePreviewKeydown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') {
        closeImagePreview();
    }
};

onMounted(() => {
    window.addEventListener('keydown', handleImagePreviewKeydown);
});

onUnmounted(() => {
    window.removeEventListener('keydown', handleImagePreviewKeydown);
});

/*
|--------------------------------------------------------------------------
| Selected Part Setup
|--------------------------------------------------------------------------
*/

const selectedPartSetup = computed(() => {
    if (!props.form.part_id || !props.form.setup_id) {
        return undefined;
    }

    return props.partSetups.find(
        (partSetup) =>
            partSetup.part_id === props.form.part_id &&
            partSetup.setup_id === props.form.setup_id,
    );
});

/*
|--------------------------------------------------------------------------
| Selected Setup Image
|--------------------------------------------------------------------------
*/

const selectedSetupImage = computed(() => {
    return selectedPartSetup.value?.image ?? null;
});

/*
|--------------------------------------------------------------------------
| Production Time
|--------------------------------------------------------------------------
|
| Production Time = Quantity × Actual Cycle Time
|--------------------------------------------------------------------------
*/

const productionTimeDisplay = computed(() => {
    const quantity = Number(props.form.quantity) || 0;
    const actualCycleTime = Number(props.form.actual_cycle_time) || 0;

    return formatDuration(quantity * actualCycleTime);
});

/*
|--------------------------------------------------------------------------
| Actual Cycle Time Input
|--------------------------------------------------------------------------
*/

const actualCycleTimeInput = ref(
    formatDuration(props.form.actual_cycle_time),
);

/*
|--------------------------------------------------------------------------
| Sync Actual Cycle Time
|--------------------------------------------------------------------------
*/

const syncActualCycleTime = (): void => {
    const seconds = parseDuration(actualCycleTimeInput.value);

    if (seconds === null) {
        actualCycleTimeInput.value = formatDuration(
            props.form.actual_cycle_time,
        );

        return;
    }

    props.form.actual_cycle_time = seconds;
    actualCycleTimeInput.value = formatDuration(seconds);

    props.form.clearErrors('actual_cycle_time');
};

/*
|--------------------------------------------------------------------------
| Apply Part Setup Defaults
|--------------------------------------------------------------------------
*/

const applyPartSetupDefaults = (): void => {
    const partSetup = selectedPartSetup.value;

    if (!partSetup) {
        props.form.part_setup_id = null;

        /*
         * Only reset cycle-time values when Part or Setup
         * is actually missing.
         */
        if (!props.form.part_id || !props.form.setup_id) {
            props.form.machine_cycle_time = 0;
            props.form.actual_cycle_time = 0;

            actualCycleTimeInput.value = '00:00:00';
        }

        return;
    }

    props.form.part_setup_id = partSetup.id;
    props.form.machine_cycle_time =
        partSetup.machine_cycle_time_seconds;
    props.form.actual_cycle_time =
        partSetup.actual_cycle_time_seconds;

    actualCycleTimeInput.value = formatDuration(
        partSetup.actual_cycle_time_seconds,
    );
};

/*
|--------------------------------------------------------------------------
| Reset Operator Defaults
|--------------------------------------------------------------------------
*/

const resetOperatorDefaults = (): void => {
    props.form.shift = null;
    props.form.machine_id = null;
    props.form.part_id = null;
    props.form.setup_id = null;

    selectedPart.value = null;
    selectedSetup.value = null;

    applyPartSetupDefaults();
};

/*
|--------------------------------------------------------------------------
| Apply Last Report
|--------------------------------------------------------------------------
*/

const applyLastReport = (userId: number | null): void => {
    if (!userId) {
        resetOperatorDefaults();

        return;
    }

    const lastReport = props.lastReports[String(userId)];

    if (!lastReport) {
        resetOperatorDefaults();

        return;
    }

    props.form.shift = lastReport.shift;
    props.form.machine_id = lastReport.machine_id;
    props.form.part_id = lastReport.part_id;
    props.form.setup_id = lastReport.setup_id;

    applyPartSetupDefaults();
};

/*
|--------------------------------------------------------------------------
| Watch Actual Cycle Time
|--------------------------------------------------------------------------
*/

watch(
    () => props.form.actual_cycle_time,
    (seconds) => {
        const formatted = formatDuration(seconds);

        if (actualCycleTimeInput.value !== formatted) {
            actualCycleTimeInput.value = formatted;
        }
    },
);

/*
|--------------------------------------------------------------------------
| Watch Operator
|--------------------------------------------------------------------------
*/

watch(
    () => props.form.user_id,
    (userId, previousUserId) => {
        if (props.isCreate && previousUserId === undefined) {
            applyLastReport(userId);

            return;
        }

        if (
            props.isCreate &&
            props.canSelectOperator &&
            previousUserId !== undefined &&
            userId !== previousUserId
        ) {
            applyLastReport(userId);
        }
    },
    {
        immediate: true,
    },
);

/*
|--------------------------------------------------------------------------
| Watch Part + Setup
|--------------------------------------------------------------------------
*/

watch(
    [() => props.form.part_id, () => props.form.setup_id],
    () => {
        applyPartSetupDefaults();
    },
);

/*
|--------------------------------------------------------------------------
| Helpers
|--------------------------------------------------------------------------
*/

function formatDuration(
    totalSeconds: string | number | null | undefined,
): string {
    const numericSeconds = Number(totalSeconds);

    const seconds = Number.isFinite(numericSeconds)
        ? Math.max(0, Math.floor(numericSeconds))
        : 0;

    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = seconds % 60;

    return [
        hours.toString().padStart(2, '0'),
        minutes.toString().padStart(2, '0'),
        remainingSeconds.toString().padStart(2, '0'),
    ].join(':');
}

function parseDuration(value: string): number | null {
    const match = value.trim().match(/^(\d+):([0-5]\d):([0-5]\d)$/);

    if (!match) {
        return null;
    }

    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    const seconds = Number(match[3]);

    return hours * 3600 + minutes * 60 + seconds;
}

/*
|--------------------------------------------------------------------------
| Frontend Validation
|--------------------------------------------------------------------------
*/

const {errors: frontendErrors, validate} = useZodFormValidation(
    operatorWorkLogSchema,
    () => props.form,
);

const handleSubmit = (): void => {
    if (validate()) {
        emit('submit');
    }
};
</script>

<template>
    <form
        class="min-w-0 space-y-6"
        @submit.prevent="handleSubmit"
    >
        <!-- Production Work -->

        <FormSection
            :description="operatorWorkLogPage.form.sectionDescription"
            :title="operatorWorkLogPage.form.sectionTitle"
        >
            <div class="grid min-w-0 gap-5 md:grid-cols-2">
                <!-- Operator -->

                <AppField
                    v-if="canSelectOperator"
                    :label="operatorWorkLogPage.form.operatorLabel"
                    input-id="work-log-operator"
                    required
                >
                    <AppEmployeeSelect
                        v-model="form.user_id"
                        :disabled="processing || !isCreate"
                        :error="frontendErrors.user_id ?? props.errors.user_id"
                        :icon="User"
                        :placeholder="
                            operatorWorkLogPage.form.operatorPlaceholder
                        "
                        :role="['operator', 'supervisor']"
                        searchable
                    />
                </AppField>

                <!-- Work Date -->

                <AppField
                    :label="operatorWorkLogPage.form.workDateLabel"
                    input-id="work-log-date"
                    required
                >
                    <AppInput
                        id="work-log-date"
                        v-model="form.work_date"
                        :disabled="processing || !isCreate"
                        :error="
                            frontendErrors.work_date ?? props.errors.work_date
                        "
                        :icon="CalendarDays"
                        :placeholder="
                            operatorWorkLogPage.form.workDatePlaceholder
                        "
                        type="date"
                    />
                </AppField>

                <!-- Shift -->

                <AppField
                    :label="operatorWorkLogPage.form.shiftLabel"
                    input-id="work-log-shift"
                    required
                >
                    <AppUserShiftSelect
                        v-model="form.shift"
                        :disabled="processing || !isCreate"
                        :error="frontendErrors.shift ?? props.errors.shift"
                        :icon="Clock3"
                        :placeholder="operatorWorkLogPage.form.shiftPlaceholder"
                        clearable
                    />
                </AppField>

                <!-- Machine -->

                <AppField
                    :label="operatorWorkLogPage.form.machineLabel"
                    input-id="work-log-machine"
                    required
                >
                    <AppMachineSelect
                        v-model="form.machine_id"
                        :disabled="processing || !isCreate"
                        :error="
                            frontendErrors.machine_id ?? props.errors.machine_id
                        "
                        :icon="Cog"
                        :placeholder="
                            operatorWorkLogPage.form.machinePlaceholder
                        "
                        searchable
                    />
                </AppField>

                <!-- Part -->

                <div class="min-w-0 space-y-3">
                    <AppField
                        :label="operatorWorkLogPage.form.partLabel"
                        input-id="work-log-part"
                        required
                    >
                        <AppPartSelect
                            v-model="form.part_id"
                            :disabled="processing || !isCreate"
                            :error="
                                frontendErrors.part_id ?? props.errors.part_id
                            "
                            :icon="Wrench"
                            :placeholder="
                                operatorWorkLogPage.form.partPlaceholder
                            "
                            searchable
                            @part="handleSelectedPart"
                        />
                    </AppField>

                    <button
                        v-if="selectedPart?.image"
                        type="button"
                        class="group flex w-full items-center gap-3 rounded-lg border border-border bg-muted/30 p-2 text-left transition-colors hover:bg-muted/60"
                        :disabled="processing"
                        @click="
                            openImagePreview(
                                selectedPart.label,
                                selectedPart.image,
                            )
                        "
                    >
                        <img
                            :src="selectedPart.image"
                            :alt="`${selectedPart.label} image`"
                            class="size-16 shrink-0 rounded-md border border-border bg-background object-contain p-1"
                            loading="lazy"
                        />

                        <span class="min-w-0 flex-1">
                            <span class="block text-sm font-medium">
                                {{ selectedPart.label }}
                            </span>

                            <span
                                class="mt-1 block text-xs text-muted-foreground"
                            >
                                Part image · Click to enlarge
                            </span>
                        </span>

                        <ImageIcon
                            class="mr-2 size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground"
                        />
                    </button>
                </div>

                <!-- Setup -->

                <div class="min-w-0 space-y-3">
                    <AppField
                        :label="operatorWorkLogPage.form.setupLabel"
                        input-id="work-log-setup"
                        required
                    >
                        <AppSetupSelect
                            v-model="form.setup_id"
                            :disabled="processing || !isCreate"
                            :error="
                                frontendErrors.setup_id ?? props.errors.setup_id
                            "
                            :icon="Settings2"
                            :part-id="form.part_id"
                            :placeholder="
                                operatorWorkLogPage.form.setupPlaceholder
                            "
                            searchable
                            @setup="handleSelectedSetup"
                        />
                    </AppField>

                    <button
                        v-if="selectedSetupImage"
                        type="button"
                        class="group flex w-full items-center gap-3 rounded-lg border border-border bg-muted/30 p-2 text-left transition-colors hover:bg-muted/60"
                        :disabled="processing"
                        @click="
                            openImagePreview(
                                selectedSetup?.label ?? 'Setup',
                                selectedSetupImage,
                            )
                        "
                    >
                        <img
                            :src="selectedSetupImage"
                            :alt="`${selectedSetup?.label ?? 'Setup'} image`"
                            class="size-16 shrink-0 rounded-md border border-border bg-background object-contain p-1"
                            loading="lazy"
                        />

                        <span class="min-w-0 flex-1">
                            <span class="block text-sm font-medium">
                                {{ selectedSetup?.label ?? 'Setup' }}
                            </span>

                            <span
                                class="mt-1 block text-xs text-muted-foreground"
                            >
                                Setup image · Click to enlarge
                            </span>
                        </span>

                        <ImageIcon
                            class="mr-2 size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground"
                        />
                    </button>
                </div>

                <!-- Actual Cycle Time -->

                <AppField
                    :label="operatorWorkLogPage.form.actualCycleTimeLabel"
                    input-id="work-log-actual-cycle-time"
                    required
                >
                    <AppInput
                        id="work-log-actual-cycle-time"
                        v-model="actualCycleTimeInput"
                        :disabled="processing || !selectedPartSetup"
                        :error="
                            frontendErrors.actual_cycle_time ??
                            props.errors.actual_cycle_time
                        "
                        :icon="Clock3"
                        :placeholder="
                            operatorWorkLogPage.form
                                .actualCycleTimePlaceholder ?? '00:00:00'
                        "
                        type="text"
                        @blur="syncActualCycleTime"
                    />
                </AppField>

                <!-- Quantity -->

                <AppField
                    :label="operatorWorkLogPage.form.quantityLabel"
                    input-id="work-log-quantity"
                    required
                >
                    <AppInput
                        id="work-log-quantity"
                        v-model.number="form.quantity"
                        :disabled="processing"
                        :error="
                            frontendErrors.quantity ?? props.errors.quantity
                        "
                        :icon="Hash"
                        :placeholder="
                            operatorWorkLogPage.form.quantityPlaceholder
                        "
                        min="1"
                        type="number"
                    />
                </AppField>

                <!-- Rejection Quantity -->

                <AppField
                    :label="operatorWorkLogPage.form.rejectionQuantityLabel"
                    input-id="work-log-rejection-quantity"
                >
                    <AppInput
                        id="work-log-rejection-quantity"
                        v-model.number="form.rejection_quantity"
                        :disabled="processing"
                        :error="
                            frontendErrors.rejection_quantity ??
                            props.errors.rejection_quantity
                        "
                        :icon="Hash"
                        :placeholder="
                            operatorWorkLogPage.form
                                .rejectionQuantityPlaceholder
                        "
                        min="0"
                        type="number"
                    />
                </AppField>

                <!-- Production Time -->

                <AppField
                    :label="operatorWorkLogPage.form.productionTimeLabel"
                    input-id="work-log-production-time"
                >
                    <AppInput
                        id="work-log-production-time"
                        :icon="Clock3"
                        :model-value="productionTimeDisplay"
                        disabled
                        readonly
                    />
                </AppField>
            </div>
        </FormSection>

        <!-- Additional Information -->

        <FormSection
            description="Add any relevant remarks about this work."
            title="Additional Information"
        >
            <AppField
                :label="operatorWorkLogPage.form.remarksLabel"
                input-id="work-log-remarks"
            >
                <AppInput
                    id="work-log-remarks"
                    v-model="form.remarks"
                    :disabled="processing"
                    :error="frontendErrors.remarks ?? props.errors.remarks"
                    :icon="MessageSquare"
                    :placeholder="operatorWorkLogPage.form.remarksPlaceholder"
                />
            </AppField>
        </FormSection>

        <!-- Error Message -->
        <Alert
            v-if="props.toast?.type === 'error' && props.toast.message"
            aria-live="polite"
            variant="destructive"
        >
            <AlertCircle class="size-4" />

            <AlertTitle>
                Unable to Save Work Log
            </AlertTitle>

            <AlertDescription>
                {{ props.toast.message }}
            </AlertDescription>
        </Alert>

        <!-- Actions -->
        <FormActions
            :cancel-label="operatorWorkLogPage.form.cancelLabel"
            :processing="processing"
            :submit-label="submitLabel"
            @cancel="emit('cancel')"
        />
    </form>

    <!-- Full-screen Image Preview -->
    <Teleport to="body">
        <Transition
            enter-active-class="transition-opacity duration-200"
            enter-from-class="opacity-0"
            enter-to-class="opacity-100"
            leave-active-class="transition-opacity duration-150"
            leave-from-class="opacity-100"
            leave-to-class="opacity-0"
        >
            <div
                v-if="activeImage"
                class="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
                role="dialog"
                aria-modal="true"
                :aria-label="`${activeImage.title} image preview`"
                @click.self="closeImagePreview"
            >
                <div
                    class="relative flex max-h-full w-full max-w-5xl flex-col items-center gap-3"
                >
                    <div
                        class="flex w-full items-center justify-between gap-4 text-white"
                    >
                        <p class="min-w-0 truncate text-sm font-medium">
                            {{ activeImage.title }}
                        </p>

                        <button
                            type="button"
                            class="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
                            aria-label="Close image preview"
                            @click="closeImagePreview"
                        >
                            <X class="size-5" />
                        </button>
                    </div>

                    <img
                        :src="activeImage.image"
                        :alt="activeImage.title"
                        class="max-h-[calc(100dvh-7rem)] max-w-full rounded-lg object-contain"
                    />

                    <p class="text-xs text-white/60">
                        Press Escape or click outside to close
                    </p>
                </div>
            </div>
        </Transition>
    </Teleport>
</template>
