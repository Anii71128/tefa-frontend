
<script setup>
import { computed, onMounted, ref } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  FileCheck,
  FileText,
  Package,
  RefreshCw,
  ShieldCheck,
  Truck,
} from "lucide-vue-next";
import MainLayout from "../components/layouts/MainLayout.vue";
import {
  getOrderProgress,
  approveOrderResult,
} from "../services/auth";


const route = useRoute();
const router = useRouter();

const orderData = ref(null);
const items = ref([]);
const isLoading = ref(true);
const isApproving = ref(false);
const errorMessage = ref("");
const successMessage = ref("");

const order = computed(() => orderData.value?.order || {});

const STATUS_LABELS = {
  planned: "Menunggu produksi",
  in_progress: "Sedang dikerjakan",
  qc: "Pemeriksaan kualitas",
  revision: "Perlu revisi",
  completed: "Produksi selesai",
};

const ORDER_LABELS = {
  pending: "Menunggu persetujuan guru",
  approved: "Pesanan disetujui",
  processing: "Sedang diproses",
  completed: "Produksi selesai",
  rejected: "Pesanan ditolak",
};

const PAYMENT_LABELS = {
  unpaid: "Belum dibayar",
  paid: "Sudah dibayar",
};

const statusLabel = (status) =>
  STATUS_LABELS[status] || status || "Belum tersedia";

const progressValue = (value) =>
  Math.min(100, Math.max(0, Number(value) || 0));

const formatDate = (value) => {
  if (!value) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "long",
  }).format(new Date(value));
};

const loadProgress = async () => {
  isLoading.value = true;
  errorMessage.value = "";

  try {
    const response = await getOrderProgress(route.params.id);

    orderData.value = response;
    items.value = response.items || [];
  } catch (error) {
    console.error("Gagal memuat progres pesanan:", error);

    if (error.response?.status === 404 || error.response?.status === 403) {
      errorMessage.value =
        "Pesanan tidak ditemukan atau Anda tidak memiliki akses.";
    } else if (error.response?.status === 401) {
      errorMessage.value = "Sesi login berakhir. Silakan login kembali.";
    } else {
      errorMessage.value =
        error.response?.data?.message ||
        "Progres pesanan belum dapat dimuat. Silakan coba kembali.";
    }
  } finally {
    isLoading.value = false;
  }
};

const confirmApproval = async () => {
  if (isApproving.value || !order.value.all_results_available) return;

  const confirmed = window.confirm(
    "Apakah Anda yakin sudah memeriksa seluruh hasil akhir dan menyetujuinya?",
  );

  if (!confirmed) return;

  isApproving.value = true;
  errorMessage.value = "";
  successMessage.value = "";

  try {
    await approveOrderResult(route.params.id);

    successMessage.value = "Hasil akhir pesanan berhasil disetujui.";

    await loadProgress();

    await router.push({
      name: "testimonial-form",
      query: {
        order_id: String(order.value.id),
        order_number: order.value.order_number,
      },
    });
  } catch (error) {
    console.error("Gagal menyetujui hasil akhir:", error);

    errorMessage.value =
      error.response?.data?.message ||
      "Hasil akhir gagal disetujui. Silakan coba kembali.";
  } finally {
    isApproving.value = false;
  }
};

onMounted(loadProgress);
</script>

<template>
  <MainLayout>
    <section class="mx-auto max-w-5xl space-y-6">
      <!-- Header -->
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <RouterLink
            to="/orders"
            class="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-neutral-500 transition hover:text-primary-700"
          >
            <ArrowLeft class="size-4" />
            Kembali ke pesanan
          </RouterLink>

          <h1 class="text-2xl font-extrabold tracking-tight text-neutral-900">
            Progres Pesanan
          </h1>
          <p class="mt-1 text-sm text-neutral-500">
            Pantau proses pengerjaan hingga hasil akhir pesanan Anda.
          </p>
        </div>

        <button
          type="button"
          :disabled="isLoading"
          class="inline-flex items-center gap-2 rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-50 disabled:opacity-50"
          @click="loadProgress"
        >
          <RefreshCw
            class="size-4"
            :class="isLoading ? 'animate-spin' : ''"
          />
          Muat ulang
        </button>
      </div>

      <!-- Loading -->
      <div
        v-if="isLoading && !orderData"
        class="rounded-3xl border border-neutral-200 bg-white p-8 text-center"
      >
        <RefreshCw class="mx-auto size-8 animate-spin text-primary-700" />
        <p class="mt-3 text-sm font-medium text-neutral-500">
          Memuat progres pesanan...
        </p>
      </div>

      <!-- Error -->
      <div
        v-else-if="errorMessage && !orderData"
        role="alert"
        class="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700"
      >
        {{ errorMessage }}

        <button
          type="button"
          class="ml-2 font-bold underline"
          @click="loadProgress"
        >
          Coba lagi
        </button>
      </div>

      <template v-else-if="orderData">
        <!-- Informasi pesanan -->
        <div
          class="overflow-hidden rounded-3xl border border-neutral-200 bg-white"
        >
          <div
            class="flex flex-col justify-between gap-4 border-b border-neutral-100 p-5 sm:flex-row sm:items-center sm:p-6"
          >
            <div>
              <p class="text-xs font-medium text-neutral-500">
                Nomor pesanan
              </p>
              <h2 class="mt-1 break-all text-lg font-extrabold text-neutral-900">
                {{ order.order_number }}
              </h2>
            </div>

            <div class="flex flex-wrap gap-2">
              <span
                class="rounded-full bg-primary-50 px-3 py-1.5 text-xs font-bold text-primary-700"
              >
                {{ ORDER_LABELS[order.status] || order.status }}
              </span>

              <span
                class="rounded-full bg-neutral-100 px-3 py-1.5 text-xs font-bold text-neutral-700"
              >
                {{ PAYMENT_LABELS[order.payment_status] || order.payment_status }}
              </span>
            </div>
          </div>

          <div class="grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
            <div class="flex items-center gap-3">
              <div
                class="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-700"
              >
                <Package class="size-5" />
              </div>
              <div>
                <p class="text-xs text-neutral-500">Jumlah produk</p>
                <p class="mt-0.5 text-sm font-bold text-neutral-900">
                  {{ items.length }} jenis produk
                </p>
              </div>
            </div>

            <div class="flex items-center gap-3">
              <div
                class="flex size-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700"
              >
                <Truck class="size-5" />
              </div>
              <div>
                <p class="text-xs text-neutral-500">Status pesanan</p>
                <p class="mt-0.5 text-sm font-bold text-neutral-900">
                  {{ ORDER_LABELS[order.status] || order.status }}
                </p>
              </div>
            </div>
          </div>
        </div>

        <!-- Daftar progres produk -->
        <div class="space-y-4">
          <div>
            <h2 class="text-lg font-extrabold text-neutral-900">
              Detail Proses Produksi
            </h2>
            <p class="mt-1 text-sm text-neutral-500">
              Berikut perkembangan pengerjaan setiap produk dalam pesanan Anda.
            </p>
          </div>

          <div
            v-if="!items.length"
            class="rounded-2xl border border-neutral-200 bg-white p-6 text-center text-sm text-neutral-500"
          >
            Belum ada item produk pada pesanan ini.
          </div>

          <article
            v-for="item in items"
            :key="item.order_item_id"
            class="rounded-3xl border border-neutral-200 bg-white p-5 sm:p-6"
          >
            <div class="flex flex-col justify-between gap-3 sm:flex-row">
              <div class="flex items-start gap-3">
                <div
                  class="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary-50 text-primary-700"
                >
                  <Package class="size-6" />
                </div>

                <div class="min-w-0">
                  <h3 class="font-bold text-neutral-900">
                    {{ item.product?.name || "Produk TEFA" }}
                  </h3>
                  <p class="mt-1 text-xs text-neutral-500">
                    Jumlah pesanan: {{ item.quantity }}
                  </p>
                </div>
              </div>

              <span
                class="h-fit w-fit rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-xs font-semibold text-neutral-700"
              >
                {{
                  item.production
                    ? statusLabel(item.production.status)
                    : "Belum ada produksi"
                }}
              </span>
            </div>

            <div class="mt-6">
              <div class="mb-2 flex items-center justify-between gap-3">
                <p class="text-sm font-semibold text-neutral-700">
                  Progres pengerjaan
                </p>

                <p class="text-sm font-extrabold text-primary-700">
                  {{ progressValue(item.production?.progress) }}%
                </p>
              </div>

              <div class="h-2.5 overflow-hidden rounded-full bg-neutral-100">
                <div
                  class="h-full rounded-full bg-primary-600 transition-all duration-500"
                  :style="{
                    width: `${progressValue(item.production?.progress)}%`,
                  }"
                ></div>
              </div>

              <p class="mt-2 text-xs text-neutral-500">
                {{
                  item.production?.production_date
                    ? `Tanggal produksi: ${formatDate(item.production.production_date)}`
                    : "Jadwal produksi belum tersedia."
                }}
              </p>
            </div>

            <!-- Hasil akhir -->
            <div
              class="mt-5 rounded-2xl border p-4"
              :class="
                item.production?.final_result_available
                  ? 'border-primary-200 bg-primary-50/60'
                  : 'border-neutral-200 bg-neutral-50'
              "
            >
              <div class="flex items-start gap-3">
                <div
                  class="flex size-10 shrink-0 items-center justify-center rounded-xl"
                  :class="
                    item.production?.final_result_available
                      ? 'bg-primary-100 text-primary-700'
                      : 'bg-neutral-200 text-neutral-500'
                  "
                >
                  <FileCheck class="size-5" />
                </div>

                <div class="min-w-0 flex-1">
                  <p class="text-sm font-bold text-neutral-900">
                    Hasil Akhir Produksi
                  </p>

                  <p
                    v-if="item.production?.final_result_available"
                    class="mt-1 text-xs leading-relaxed text-primary-700"
                  >
                    File hasil akhir sudah tersedia. Silakan periksa hasilnya.
                  </p>

                  <p v-else class="mt-1 text-xs leading-relaxed text-neutral-500">
                    File hasil akhir belum tersedia. Silakan periksa kembali
                    setelah guru menyelesaikan produksi.
                  </p>

                  <a
                    v-if="item.production?.final_result_file"
                    :href="item.production.final_result_file"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="mt-3 inline-flex items-center gap-2 rounded-lg bg-primary-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-primary-800"
                  >
                    <FileText class="size-4" />
                    Lihat File Hasil Akhir
                  </a>
                </div>
              </div>
            </div>
          </article>
        </div>

        <!-- Persetujuan hasil -->
        <div
          class="rounded-3xl border p-5 sm:p-6"
          :class="
            order.result_approved
              ? 'border-primary-200 bg-primary-50/60'
              : 'border-neutral-200 bg-white'
          "
        >
          <div class="flex items-start gap-3">
            <div
              class="flex size-11 shrink-0 items-center justify-center rounded-xl"
              :class="
                order.result_approved
                  ? 'bg-primary-100 text-primary-700'
                  : 'bg-neutral-100 text-neutral-600'
              "
            >
              <ShieldCheck class="size-6" />
            </div>

            <div class="min-w-0 flex-1">
              <h2 class="font-extrabold text-neutral-900">
                Persetujuan Hasil Akhir
              </h2>

              <p
                v-if="order.result_approved"
                class="mt-1 text-sm leading-relaxed text-primary-700"
              >
                Anda telah menyetujui hasil akhir pesanan ini pada
                {{ formatDate(order.result_approved_at) }}.
              </p>

              <p
                v-else-if="order.all_results_available"
                class="mt-1 text-sm leading-relaxed text-neutral-600"
              >
                Seluruh hasil akhir sudah tersedia. Silakan periksa file setiap
                produk terlebih dahulu sebelum memberikan persetujuan.
              </p>

              <p v-else class="mt-1 text-sm leading-relaxed text-neutral-600">
                Tombol persetujuan akan tersedia setelah semua produk selesai
                diproduksi dan seluruh file hasil akhir diunggah oleh guru.
              </p>
            </div>
          </div>

          <div
            v-if="errorMessage"
            role="alert"
            class="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {{ errorMessage }}
          </div>

          <div
            v-if="successMessage"
            role="status"
            class="mt-4 rounded-xl border border-primary-200 bg-primary-50 px-4 py-3 text-sm text-primary-700"
          >
            {{ successMessage }}
          </div>

          <div class="mt-5 border-t border-neutral-200 pt-5">
            <button
              v-if="order.all_results_available && !order.result_approved"
              type="button"
              :disabled="isApproving"
              class="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-primary-800 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              @click="confirmApproval"
            >
              <CheckCircle2 class="size-4" />
              {{
                isApproving
                  ? "Menyimpan persetujuan..."
                  : "Setujui Hasil Akhir"
              }}
            </button>

            <RouterLink
              v-else-if="order.result_approved"
              :to="{
                name: 'testimonial-form',
                query: {
                  order_id: String(order.id),
                  order_number: order.order_number,
                },
              }"
              class="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-primary-800 sm:w-auto"
            >
              <CheckCircle2 class="size-4" />
              Berikan Testimoni
            </RouterLink>

            <div
              v-else
              class="inline-flex items-center gap-2 text-xs font-medium text-neutral-400"
            >
              <Clock3 class="size-4" />
              Menunggu hasil akhir dari guru
            </div>
          </div>
        </div>
      </template>
    </section>
  </MainLayout>
</template>
