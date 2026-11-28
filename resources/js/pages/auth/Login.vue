<script lang="ts" setup>
import {BrowserMultiFormatReader} from '@zxing/browser';
import {Head, useForm} from '@inertiajs/vue3';
import {Camera, LockKeyhole, ScanQrCode, UserRound, X,} from '@lucide/vue';
import {computed, nextTick, onMounted, onUnmounted, ref,} from 'vue';

import AppInput from '@/components/common/AppInput.vue';
import AppField from '@/components/form/AppField.vue';
import {Button} from '@/components/ui/button';
import {Checkbox} from '@/components/ui/checkbox';
import {Label} from '@/components/ui/label';
import {Spinner} from '@/components/ui/spinner';
import {useZodFormValidation} from '@/composables/useZodFormValidation';
import {loginSchema} from '@/schemas/loginSchema';
import {store} from '@/routes/login';

defineOptions({
    layout: {
        title: 'Log in to your account',
        description:
            'Enter your employee code and password below to log in',
    },
});

const props = defineProps<{
    status?: string;
}>();

const form = useForm({
    employee_code: '',
    password: '',
    remember: false,
});

const qrForm = useForm({
    token: '',
});

const {errors: frontendErrors, validate} = useZodFormValidation(
    loginSchema,
    () => form,
);

const isMobile = ref(false);
const showQrScanner = ref(false);
const isStartingScanner = ref(false);
const scannerError = ref('');
const videoElement = ref<HTMLVideoElement | null>(null);

const reader = new BrowserMultiFormatReader();

let scannerControls: {stop: () => void} | null = null;
let hasScanned = false;

const qrLoginAvailable = computed(() => isMobile.value);

const handleSubmit = () => {
    if (!validate()) {
        return;
    }

    form.submit(store(), {
        onFinish: () => {
            form.reset('password');
        },
    });
};

const stopScanner = () => {
    scannerControls?.stop();
    scannerControls = null;
    isStartingScanner.value = false;
};

const closeQrScanner = () => {
    stopScanner();
    showQrScanner.value = false;
    scannerError.value = '';
    hasScanned = false;
};

const handleQrScan = (token: string) => {
    if (hasScanned || qrForm.processing) {
        return;
    }

    hasScanned = true;
    stopScanner();

    scannerError.value = '';
    qrForm.token = token;

    qrForm.post('/login/qr', {
        onError: () => {
            scannerError.value =
                qrForm.errors.token ??
                'Unable to log in using this QR code. Please try again.';

            hasScanned = false;
        },
        onFinish: () => {
            qrForm.reset();
        },
    });
};

const startScanner = async () => {
    if (qrForm.processing) {
        return;
    }

    scannerError.value = '';
    hasScanned = false;
    isStartingScanner.value = true;

    await nextTick();

    if (!videoElement.value) {
        isStartingScanner.value = false;
        scannerError.value = 'Camera preview is unavailable.';
        return;
    }

    try {
        scannerControls = await reader.decodeFromConstraints(
            {
                audio: false,
                video: {
                    facingMode: {ideal: 'environment'},
                },
            },
            videoElement.value,
            (result) => {
                if (result) {
                    handleQrScan(result.getText());
                }
            },
        );
    } catch {
        isStartingScanner.value = false;
        scannerError.value =
            'Unable to access the camera. Please allow camera permission and try again.';
    }
};

const openQrScanner = async () => {
    showQrScanner.value = true;
    await startScanner();
};

onMounted(() => {
    isMobile.value =
        /Android|iPhone|iPad|iPod|Mobile|Windows Phone/i.test(
            navigator.userAgent,
        );
});

onUnmounted(() => {
    stopScanner();
});
</script>

<template>
    <Head title="Log in"/>

    <div
        v-if="props.status"
        class="mb-4 text-center text-sm font-medium text-green-600"
    >
        {{ props.status }}
    </div>

    <form class="min-w-0 space-y-6" @submit.prevent="handleSubmit">
        <div class="grid gap-5">
            <!-- Employee Code -->
            <AppField
                input-id="employee-code"
                label="Employee Code"
                required
            >
                <AppInput
                    id="employee-code"
                    v-model="form.employee_code"
                    v-focus
                    :disabled="form.processing"
                    :error="
                        frontendErrors.employee_code ??
                        form.errors.employee_code
                    "
                    :icon="UserRound"
                    autocomplete="username"
                    inputmode="numeric"
                    placeholder="0001"
                    tabindex="1"
                    type="text"
                />
            </AppField>

            <!-- Password -->
            <AppField
                input-id="employee-password"
                label="Password"
                required
            >
                <AppInput
                    id="employee-password"
                    v-model="form.password"
                    :disabled="form.processing"
                    :error="
                        frontendErrors.password ??
                        form.errors.password
                    "
                    :icon="LockKeyhole"
                    autocomplete="current-password"
                    placeholder="Password"
                    tabindex="2"
                    type="password"
                />
            </AppField>

            <!-- Remember Me -->
            <div class="flex items-center">
                <Label
                    class="flex cursor-pointer items-center gap-3"
                    for="remember"
                >
                    <Checkbox
                        id="remember"
                        v-model="form.remember"
                        :disabled="form.processing"
                        :tabindex="3"
                    />

                    <span>Remember me</span>
                </Label>
            </div>

            <!-- Submit -->
            <Button
                :disabled="form.processing"
                :tabindex="4"
                class="mt-2 w-full"
                data-test="login-button"
                type="submit"
            >
                <Spinner v-if="form.processing"/>
                <span>Log in</span>
            </Button>

            <!-- Mobile QR Login -->
            <template v-if="qrLoginAvailable">
                <div class="relative flex items-center">
                    <div class="grow border-t"/>
                    <span class="mx-3 text-xs text-muted-foreground">
                        OR
                    </span>
                    <div class="grow border-t"/>
                </div>

                <Button
                    class="w-full"
                    type="button"
                    variant="outline"
                    @click="openQrScanner"
                >
                    <ScanQrCode class="size-4"/>
                    Login with QR Code
                </Button>
            </template>
        </div>
    </form>

    <!-- QR Scanner Dialog -->
    <Teleport to="body">
        <div
            v-if="showQrScanner"
            class="fixed inset-0 z-50 flex items-center justify-center bg-background/95 p-4"
        >
            <div class="w-full max-w-sm space-y-5">
                <div class="flex items-center justify-between">
                    <div>
                        <h2 class="text-lg font-semibold">
                            {{ qrForm.processing ? 'Verifying QR Code' : 'Scan QR Code' }}
                        </h2>

                        <p class="text-sm text-muted-foreground">
                            {{
                                qrForm.processing
                                    ? 'Please wait while we verify your employee account.'
                                    : 'Position the employee QR code inside the frame.'
                            }}
                        </p>
                    </div>

                    <Button
                        size="icon"
                        type="button"
                        variant="ghost"
                        @click="closeQrScanner"
                    >
                        <X class="size-5"/>
                    </Button>
                </div>

                <!-- Validating QR Code -->
                <div
                    v-if="qrForm.processing"
                    class="flex aspect-square flex-col items-center justify-center gap-5 rounded-xl border bg-card p-6"
                >
                    <Spinner class="size-10 text-primary"/>

                    <div class="space-y-2 text-center">
                        <p class="font-semibold">
                            Validating employee...
                        </p>

                        <p class="text-sm text-muted-foreground">
                            Please wait. You will be redirected automatically after successful login.
                        </p>
                    </div>
                </div>

                <!-- Camera Preview -->
                <template v-else>
                    <div class="relative overflow-hidden rounded-xl border bg-black">
                        <video
                            ref="videoElement"
                            autoplay
                            class="aspect-square w-full object-cover"
                            muted
                            playsinline
                        />

                        <div
                            class="pointer-events-none absolute inset-8 rounded-xl border-2 border-white/80"
                        />
                    </div>

                    <!-- Starting Camera -->
                    <div
                        v-if="isStartingScanner"
                        class="flex items-center justify-center gap-2 text-sm text-muted-foreground"
                    >
                        <Spinner/>
                        Starting camera...
                    </div>

                    <!-- Scanner Error -->
                    <p
                        v-if="scannerError"
                        class="text-center text-sm text-destructive"
                        role="alert"
                    >
                        {{ scannerError }}
                    </p>

                    <!-- Retry -->
                    <Button
                        v-if="scannerError"
                        class="w-full"
                        type="button"
                        @click="startScanner"
                    >
                        <Camera class="size-4"/>
                        Try Again
                    </Button>

                    <p class="text-center text-xs text-muted-foreground">
                        Allow camera access when prompted.
                    </p>
                </template>
            </div>
        </div>
    </Teleport>
</template>
