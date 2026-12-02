<script setup>
import { computed, onMounted, ref } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import { Star, Send, MessageSquareQuote, RefreshCw } from "lucide-vue-next";
import MainLayout from "../components/layouts/MainLayout.vue";
import { addTestimonial } from "../services/testimonials";
import { getOrderProgress } from "../services/auth";

const route = useRoute();
const router = useRouter();

const name = ref("");
const rating = ref(5);
const message = ref("");
const isSubmitting = ref(false);
const errorMessage = ref("");

const isCheckingApproval = ref(true);
const isApproved = ref(false);
const verificationError = ref("");

const orderId = computed(() =>
  typeof route.query.order_id === "string" ? route.query.order_id : "",
);

const orderNumber = computed(() =>
  typeof route.query.order_number === "string" ? route.query.order_number : "",
);

const canSubmit = computed(
  () =>
    isApproved.value &&
    name.value.trim().length >= 2 &&
    message.value.trim().length >= 10 &&
    rating.value >= 1 &&
    rating.value <= 5,
);

const verifyOrderApproval = async () => {
  isCheckingApproval.value = true;
  verificationError.value = "";

  if (!orderId.value) {
    await router.replace({ name: "orders" });
    return;
  }

  try {
    const response = await getOrderProgress(orderId.value);

    if (!response.order?.result_approved) {
      await router.replace({
        name: "order-progress",
        params: { id: orderId.value },
      });
      return;
    }

    isApproved.value = true;
  } catch (error) {
    console.error("Gagal memeriksa persetujuan pesanan:", error);

    verificationError.value =
      error.response?.data?.message ||
      "Status persetujuan pesanan belum dapat diperiksa. Silakan coba kembali.";
  } finally {
    isCheckingApproval.value = false;
  }
};

function submitTestimonial() {
  if (isSubmitting.value || !isApproved.value) return;

  errorMessage.value = "";

  if (!name.value.trim() || name.value.trim().length < 2) {
    errorMessage.value = "Nama minimal terdiri dari 2 karakter.";
    return;
  }

  if (!message.value.trim() || message.value.trim().length < 10) {
    errorMessage.value = "Testimoni minimal terdiri dari 10 karakter.";
    return;
  }

  if (rating.value < 1 || rating.value > 5) {
    errorMessage.value = "Silakan pilih rating bintang.";
    return;
  }

  isSubmitting.value = true;

  try {
    addTestimonial({
      name: name.value,
      rating: rating.value,
      message: message.value,
      orderNumber: orderNumber.value,
    });

    router.push({
      name: "testimonials",
      query: { submitted: "success" },
    });
  } catch (error) {
    console.error("Gagal menyimpan testimoni:", error);
    errorMessage.value =
      "Testimoni gagal disimpan. Pastikan penyimpanan browser tersedia.";
  } finally {
    isSubmitting.value = false;
  }
}

onMounted(verifyOrderApproval);
</script>
<template>
  <MainLayout>
    <!-- Memeriksa status persetujuan -->
    <section
      v-if="isCheckingApproval"
      class="mx-auto max-w-3xl rounded-3xl border border-neutral-200 bg-white p-10 text-center"
    >
      <div class="flex justify-center">
        <RefreshCw class="size-8 animate-spin text-primary-700" />
      </div>
      <p class="mt-4 text-sm font-semibold text-neutral-700">
        Memeriksa persetujuan pesanan...
      </p>
    </section>

    <!-- Jika status persetujuan belum dapat diperiksa -->
    <section
      v-else-if="verificationError"
      class="mx-auto max-w-3xl rounded-3xl border border-red-200 bg-red-50 p-6"
    >
      <h2 class="font-bold text-red-800">Tidak dapat memeriksa pesanan</h2>
      <p class="mt-2 text-sm text-red-700">
        {{ verificationError }}
      </p>
      <button
        type="button"
        class="mt-4 rounded-xl bg-primary-700 px-5 py-2.5 text-sm font-semibold text-white"
        @click="verifyOrderApproval"
      >
        Coba lagi
      </button>
    </section>

    <!-- Form hanya tampil jika hasil sudah disetujui -->
    <section v-else-if="isApproved" class="mx-auto max-w-3xl space-y-6">
      <div>
        <p
          class="text-[11px] font-bold uppercase tracking-wide text-primary-600"
        >
          Suara Pelanggan
        </p>
        <h1
          class="mt-2 text-2xl font-extrabold tracking-tight text-neutral-900 sm:text-3xl"
        >
          Bagikan Pengalaman Anda
        </h1>
        <p class="mt-2 text-sm leading-relaxed text-neutral-500">
          Ceritakan pengalaman Anda menggunakan produk dan layanan TEFA. Masukan
          Anda membantu kami menjadi lebih baik.
        </p>
      </div>

      <div
        class="rounded-3xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-8"
      >
        <div class="flex items-center gap-3 border-b border-neutral-100 pb-5">
          <div
            class="flex size-12 items-center justify-center rounded-2xl bg-primary-50 text-primary-700"
          >
            <MessageSquareQuote class="size-6" />
          </div>
          <div>
            <h2 class="font-extrabold text-neutral-900">Form Testimoni</h2>
            <p class="mt-1 text-xs text-neutral-500">
              Isi formulir berikut dengan jujur.
            </p>
          </div>
        </div>

        <div
          v-if="orderNumber"
          class="mt-5 rounded-xl border border-primary-200 bg-primary-50 px-4 py-3"
        >
          <p class="text-xs text-primary-700">Nomor pesanan terkait</p>
          <p class="mt-1 break-all text-sm font-bold text-primary-900">
            {{ orderNumber }}
          </p>
        </div>

        <form class="mt-6 space-y-6" @submit.prevent="submitTestimonial">
          <div>
            <label
              for="testimonial-name"
              class="mb-2 block text-sm font-semibold text-neutral-800"
            >
              Nama Anda
            </label>
            <input
              id="testimonial-name"
              v-model="name"
              type="text"
              maxlength="100"
              autocomplete="name"
              placeholder="Masukkan nama Anda"
              class="h-12 w-full rounded-xl border border-neutral-200 bg-white px-4 text-sm text-neutral-800 outline-none transition focus:border-primary-700 focus:ring-2 focus:ring-primary-100"
              required
            />
          </div>

          <div>
            <label class="mb-3 block text-sm font-semibold text-neutral-800">
              Berikan Rating
            </label>

            <div class="flex items-center gap-2">
              <button
                v-for="star in 5"
                :key="star"
                type="button"
                :aria-label="`Rating ${star} bintang`"
                :aria-pressed="rating === star"
                class="rounded-lg p-1 transition hover:scale-110 focus:outline-none focus:ring-2 focus:ring-primary-300"
                @click="rating = star"
              >
                <Star
                  class="size-8"
                  :class="
                    star <= rating
                      ? 'fill-amber-400 text-amber-400'
                      : 'text-neutral-300'
                  "
                />
              </button>
              <span class="ml-2 text-sm font-semibold text-neutral-600">
                {{ rating }}/5
              </span>
            </div>
          </div>

          <div>
            <label
              for="testimonial-message"
              class="mb-2 block text-sm font-semibold text-neutral-800"
            >
              Ceritakan Pengalaman Anda
            </label>
            <textarea
              id="testimonial-message"
              v-model="message"
              rows="5"
              maxlength="1000"
              placeholder="Bagaimana pengalaman Anda membeli atau menggunakan produk TEFA?"
              class="w-full resize-y rounded-xl border border-neutral-200 bg-white px-4 py-3 text-sm leading-relaxed text-neutral-800 outline-none transition placeholder:text-neutral-400 focus:border-primary-700 focus:ring-2 focus:ring-primary-100"
              required
            ></textarea>
            <p class="mt-1 text-right text-xs text-neutral-400">
              {{ message.length }}/1000 karakter
            </p>
          </div>

          <div
            v-if="errorMessage"
            role="alert"
            class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {{ errorMessage }}
          </div>

          <div
            class="flex flex-col-reverse gap-3 border-t border-neutral-100 pt-5 sm:flex-row sm:justify-between"
          >
            <RouterLink
              to="/"
              class="inline-flex h-12 items-center justify-center rounded-xl border border-neutral-200 px-5 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-50"
            >
              Kembali ke Beranda
            </RouterLink>

            <button
              type="submit"
              :disabled="!canSubmit || isSubmitting"
              class="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary-700 px-6 text-sm font-semibold text-white transition hover:bg-primary-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send class="size-4" />
              {{ isSubmitting ? "Menyimpan..." : "Kirim Testimoni" }}
            </button>
          </div>
        </form>
      </div>
    </section>
  </MainLayout>
</template>
