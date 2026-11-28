
<script lang="ts" setup>
import {computed} from 'vue';
import {router, useForm, usePage} from '@inertiajs/vue3';

import FormLayout from '@/components/layouts/FormLayout.vue';

import {useCrudBreadcrumbs} from '@/composables/useCrudBreadcrumbs';

import {operatorWorkLogPage} from '@/config/operatorWorkLogs';

import {index as operatorWorkLogs, store} from '@/routes/operator';

import OperatorWorkLogForm from '@/pages/WorkLogs/Operator/components/OperatorWorkLogForm.vue';

import type {
    OperatorWorkLogFormData,
    OperatorWorkLogPartSetupOption,
} from '@/types/operatorWorkLog';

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

type ToastMessage = {
    type: string;
    message: string;
};

/*
|--------------------------------------------------------------------------
| Props
|--------------------------------------------------------------------------
*/

const props = defineProps<{
    partSetups: OperatorWorkLogPartSetupOption[];
    currentUserId: number;
    canSelectOperator: boolean;
    lastReports: Record<string, LastReport>;
}>();

/*
|--------------------------------------------------------------------------
| Layout
|--------------------------------------------------------------------------
*/

defineOptions({
    layout: {
        breadcrumbs: useCrudBreadcrumbs('create', {
            resource: operatorWorkLogPage.title,
            resourceUrl: operatorWorkLogs().url,
        }),
    },
});

/*
|--------------------------------------------------------------------------
| Toast
|--------------------------------------------------------------------------
*/

const page = usePage();

const toast = computed<ToastMessage | null>(() => {
    return (page.flash.toast as ToastMessage | undefined) ?? null;
});

/*
|--------------------------------------------------------------------------
| Form
|--------------------------------------------------------------------------
*/

const form = useForm<OperatorWorkLogFormData>({
    user_id: props.canSelectOperator ? null : props.currentUserId,

    work_date: new Date().toISOString().slice(0, 10),

    shift: null,

    machine_id: null,
    part_id: null,
    setup_id: null,
    part_setup_id: null,

    machine_cycle_time: 0,
    actual_cycle_time: 0,

    quantity: 1,
    rejection_quantity: 0,

    remarks: '',
});

/*
|--------------------------------------------------------------------------
| Actions
|--------------------------------------------------------------------------
*/

const handleSubmit = (): void => {
    form.post(store().url, {
        preserveScroll: true,
        preserveState: true,
    });
};

const handleCancel = (): void => {
    router.visit(operatorWorkLogs().url);
};
</script>

<template>
    <FormLayout
        :description="operatorWorkLogPage.form.createDescription"
        :title="operatorWorkLogPage.form.createTitle"
    >
        <OperatorWorkLogForm
            :can-select-operator="props.canSelectOperator"
            :current-user-id="props.currentUserId"
            :errors="form.errors"
            :form="form"
            :is-create="true"
            :last-reports="props.lastReports"
            :part-setups="props.partSetups"
            :processing="form.processing"
            :submit-label="operatorWorkLogPage.form.createSubmitLabel"
            :toast="toast"
            @cancel="handleCancel"
            @submit="handleSubmit"
        />
    </FormLayout>
</template>
