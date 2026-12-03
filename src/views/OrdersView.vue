<script setup>
import { ref, onMounted } from "vue";
import { RouterLink, useRouter } from "vue-router";
import {
  ClipboardList,
  RefreshCw,
  Package,
  CreditCard,
  Clock3,
  CheckCircle2,
  XCircle,
  ArrowRight,
  ShoppingBag,
  AlertCircle,
  CalendarDays,
  ReceiptText,
} from "lucide-vue-next";

import MainLayout from "../components/layouts/MainLayout.vue";
import { getMyOrders, simulateDemoPayment } from "../services/auth";
import { formatRupiah } from "../utils/format";

const router = useRouter();

// Pengecekan mode development dilakukan di script,
// bukan langsung di template Vue.
const isDev = import.meta.env.DEV;

const orders = ref([]);
const isLoading = ref(true);
const loadError = ref("");
const paymentMessage = ref("");
const simulatingId = ref(null);

// Mengambil daftar pesanan
async function loadOrders() {
  isLoading.value = true;
  loadError.value = "";

  try {
    const result = await getMyOrders();
    orders.value = Array.isArray(result) ? result : [];
  } catch (error) {
    console.error("Gagal mengambil pesanan:", error);

    loadError.value =
      error.response?.data?.message ||
      "Gagal memuat daftar pesanan. Silakan coba kembali.";
  } finally {
    isLoading.value = false;
  }
}

// Format tanggal
function formatDate(date) {
  if (!date) return "-";

  return new Date(date).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

// Label status pesanan
function statusLabel(status) {
  const labels = {
    pending: "Menunggu Persetujuan",
    approved: "Disetujui",
    rejected: "Ditolak",
    processing: "Sedang Diproses",
    completed: "Selesai",
    cancelled: "Dibatalkan",
  };

  return labels[status] || status || "Belum Diketahui";
}

// Label status pembayaran
function paymentLabel(status) {
  const labels = {
    unpaid: "Belum Dibayar",
    pending: "Menunggu Pembayaran",
    paid: "Lunas",
    failed: "Gagal",
    expired: "Kedaluwarsa",
  };

  return labels[status] || status || "Belum Dibayar";
}

// Warna status pesanan
function statusClass(status) {
  const classes = {
    pending: "bg-amber-50 text-amber-700 ring-amber-200",
    approved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    rejected: "bg-red-50 text-red-700 ring-red-200",
    processing: "bg-blue-50 text-blue-700 ring-blue-200",
    completed: "bg-green-50 text-green-700 ring-green-200",
    cancelled: "bg-neutral-100 text-neutral-600 ring-neutral-200",
  };

  return classes[status] || "bg-neutral-100 text-neutral-600 ring-neutral-200";
}

// Warna status pembayaran
function paymentClass(status) {
  const classes = {
    unpaid: "bg-amber-50 text-amber-700",
    pending: "bg-blue-50 text-blue-700",
    paid: "bg-emerald-50 text-emerald-700",
    failed: "bg-red-50 text-red-700",
    expired: "bg-neutral-100 text-neutral-600",
  };

  return classes[status] || "bg-neutral-100 text-neutral-600";
}

// Pesanan bisa dibayar jika sudah disetujui dan belum lunas
function canPay(order) {
  return order.status === "approved" && order.payment_status !== "paid";
}

// Menuju halaman pembayaran
function goToPayment(order) {
  router.push({
    name: "payments",
    query: {
      order: String(order.id),
    },
  });
}

// Menuju halaman progres
function goToProgress(order) {
  router.push({
    name: "order-progress",
    params: {
      id: order.id,
    },
  });
}

// Simulasi pembayaran demo
async function simulatePayment(order) {
  if (simulatingId.value !== null) return;

  const confirmed = window.confirm(
    `Apakah Anda yakin ingin melakukan simulasi pembayaran untuk pesanan #${order.id}?`,
  );

  if (!confirmed) return;

  simulatingId.value = order.id;
  paymentMessage.value = "";
  loadError.value = "";

  try {
    await simulateDemoPayment(order.id);

    paymentMessage.value =
      "Simulasi pembayaran berhasil. Status pembayaran telah diperbarui.";

    await loadOrders();

    router.push({
      name: "order-progress",
      params: {
        id: order.id,
      },
    });
  } catch (error) {
    console.error("Simulasi pembayaran gagal:", error);

    loadError.value =
      error.response?.data?.message ||
      "Simulasi pembayaran gagal. Silakan coba kembali.";
  } finally {
    simulatingId.value = null;
  }
}

onMounted(loadOrders);
</script>

<template>
  <MainLayout>
    <div class="min-h-screen bg-[#F7F9F7]">
      <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <!-- HEADER -->
        <div
          class="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <div class="mb-2 flex items-center gap-2 text-sm text-neutral-400">
              <span>Beranda</span>
              <span>/</span>
              <span class="font-medium text-[#25764C]"> Pesanan Saya </span>
            </div>

            <h1
              class="text-2xl font-bold tracking-tight text-[#202532] sm:text-3xl"
            >
              Pesanan Saya
            </h1>

            <p class="mt-2 text-sm leading-6 text-neutral-500 sm:text-base">
              Pantau status pesanan, pembayaran, dan proses produksi produk
              Anda.
            </p>
          </div>

          <button
            type="button"
            @click="loadOrders"
            :disabled="isLoading"
            class="inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm font-semibold text-neutral-700 shadow-sm transition hover:border-[#25764C] hover:text-[#25764C] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw class="h-4 w-4" :class="{ 'animate-spin': isLoading }" />
            Perbarui Pesanan
          </button>
        </div>

        <!-- INFORMASI PEMBAYARAN -->
        <div
          class="mb-7 rounded-2xl border border-[#DCEBE1] bg-[#F0F7F2] p-4 sm:p-5"
        >
          <div class="flex items-start gap-3">
            <div
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#25764C]"
            >
              <ReceiptText class="h-5 w-5" />
            </div>

            <div>
              <h3 class="text-sm font-bold text-[#205B3C]">
                Informasi Pembayaran
              </h3>

              <p class="mt-1 text-sm leading-6 text-[#527360]">
                Pesanan yang sudah disetujui guru dapat dilanjutkan ke proses
                pembayaran melalui Midtrans atau simulasi demo.
              </p>

              <RouterLink
                :to="{ name: 'payments' }"
                class="mt-3 inline-flex items-center gap-2 text-sm font-bold text-[#25764C] hover:text-[#185C38]"
              >
                Buka Halaman Pembayaran
                <ArrowRight class="h-4 w-4" />
              </RouterLink>
            </div>
          </div>
        </div>

        <!-- PESAN SIMULASI -->
        <div
          v-if="paymentMessage"
          class="mb-6 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
        >
          <CheckCircle2 class="mt-0.5 h-5 w-5 shrink-0" />
          <p>{{ paymentMessage }}</p>
        </div>

        <!-- PESAN ERROR -->
        <div
          v-if="loadError"
          class="mb-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle class="mt-0.5 h-5 w-5 shrink-0" />

          <div>
            <p class="font-semibold">Terjadi Kesalahan</p>
            <p class="mt-1">{{ loadError }}</p>
          </div>
        </div>

        <!-- LOADING -->
        <div
          v-if="isLoading"
          class="rounded-2xl border border-neutral-200 bg-white px-6 py-20 text-center shadow-sm"
        >
          <div
            class="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-[#DCEBE1] border-t-[#25764C]"
          ></div>

          <p class="text-sm font-medium text-neutral-500">
            Memuat daftar pesanan...
          </p>
        </div>

        <template v-else>
          <!-- KOSONG -->
          <div
            v-if="orders.length === 0 && !loadError"
            class="rounded-2xl border border-neutral-200 bg-white px-6 py-16 text-center shadow-sm"
          >
            <div
              class="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F0F7F2] text-[#25764C]"
            >
              <ShoppingBag class="h-8 w-8" />
            </div>

            <h2 class="mt-5 text-lg font-bold text-[#202532]">
              Belum Ada Pesanan
            </h2>

            <p class="mx-auto mt-2 max-w-md text-sm leading-6 text-neutral-500">
              Anda belum memiliki pesanan. Silakan pilih produk terlebih dahulu
              untuk mulai melakukan pemesanan.
            </p>

            <RouterLink
              to="/products"
              class="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#25764C] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1D603D]"
            >
              <Package class="h-4 w-4" />
              Lihat Produk
            </RouterLink>
          </div>

          <!-- DAFTAR PESANAN -->
          <div v-else-if="orders.length > 0" class="space-y-5">
            <div class="flex items-center justify-between">
              <div>
                <h2 class="text-lg font-bold text-[#202532]">
                  Riwayat Pesanan
                </h2>

                <p class="mt-1 text-sm text-neutral-500">
                  {{ orders.length }} pesanan ditemukan
                </p>
              </div>

              <div
                class="hidden items-center gap-2 rounded-full bg-white px-3 py-2 text-xs font-medium text-neutral-500 ring-1 ring-neutral-200 sm:flex"
              >
                <ClipboardList class="h-4 w-4 text-[#25764C]" />
                Daftar Pesanan
              </div>
            </div>

            <article
              v-for="order in orders"
              :key="order.id"
              class="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm transition hover:border-[#C9DFD0]"
            >
              <!-- HEADER PESANAN -->
              <div
                class="flex flex-col gap-4 border-b border-neutral-100 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6"
              >
                <div>
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="text-sm font-bold text-[#202532]">
                      Pesanan #{{ order.id }}
                    </span>

                    <span
                      class="rounded-full px-2.5 py-1 text-[11px] font-bold ring-1"
                      :class="statusClass(order.status)"
                    >
                      {{ statusLabel(order.status) }}
                    </span>
                  </div>

                  <div
                    class="mt-2 flex items-center gap-2 text-xs text-neutral-400"
                  >
                    <CalendarDays class="h-3.5 w-3.5" />
                    {{ formatDate(order.created_at) }}
                  </div>
                </div>

                <div class="flex flex-col items-start gap-1 sm:items-end">
                  <span class="text-xs text-neutral-400"> Total Pesanan </span>

                  <span class="text-lg font-bold text-[#25764C]">
                    {{ formatRupiah(order.total_amount || 0) }}
                  </span>
                </div>
              </div>

              <!-- BODY PESANAN -->
              <div class="p-5 sm:p-6">
                <div
                  class="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between"
                >
                  <!-- INFORMASI STATUS -->
                  <div class="min-w-0 flex-1">
                    <!-- STATUS PESANAN -->
                    <div class="flex items-start gap-3">
                      <div
                        class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-neutral-50 text-neutral-500"
                      >
                        <Package class="h-5 w-5" />
                      </div>

                      <div class="min-w-0">
                        <p class="text-sm font-semibold text-[#202532]">
                          Status Pesanan
                        </p>

                        <p class="mt-1 text-sm text-neutral-500">
                          <template v-if="order.status === 'pending'">
                            Pesanan sedang menunggu persetujuan guru.
                          </template>

                          <template v-else-if="order.status === 'approved'">
                            Pesanan telah disetujui guru.
                          </template>

                          <template v-else-if="order.status === 'rejected'">
                            Pesanan tidak disetujui.
                          </template>

                          <template v-else-if="order.status === 'completed'">
                            Pesanan telah selesai diproses.
                          </template>

                          <template v-else>
                            Pantau perkembangan pesanan Anda melalui halaman
                            progres.
                          </template>
                        </p>
                      </div>
                    </div>

                    <!-- STATUS PEMBAYARAN -->
                    <div class="mt-5 flex items-start gap-3">
                      <div
                        class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F0F7F2] text-[#25764C]"
                      >
                        <CreditCard class="h-5 w-5" />
                      </div>

                      <div class="min-w-0">
                        <p class="text-sm font-semibold text-[#202532]">
                          Status Pembayaran
                        </p>

                        <div class="mt-1 flex flex-wrap items-center gap-2">
                          <span
                            class="rounded-full px-2.5 py-1 text-xs font-bold"
                            :class="paymentClass(order.payment_status)"
                          >
                            {{ paymentLabel(order.payment_status) }}
                          </span>

                          <span
                            v-if="order.payment_status === 'paid'"
                            class="inline-flex items-center gap-1 text-xs font-medium text-emerald-600"
                          >
                            <CheckCircle2 class="h-3.5 w-3.5" />
                            Pembayaran berhasil
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <!-- TOMBOL AKSI -->
                  <div class="flex w-full flex-col gap-2 lg:w-56">
                    <!-- MENUNGGU PERSETUJUAN -->
                    <div
                      v-if="order.status === 'pending'"
                      class="flex items-center justify-center gap-2 rounded-xl bg-amber-50 px-4 py-3 text-center text-xs font-semibold text-amber-700"
                    >
                      <Clock3 class="h-4 w-4 shrink-0" />
                      Menunggu Persetujuan
                    </div>

                    <!-- DITOLAK -->
                    <div
                      v-else-if="order.status === 'rejected'"
                      class="flex items-center justify-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-center text-xs font-semibold text-red-700"
                    >
                      <XCircle class="h-4 w-4" />
                      Pesanan Ditolak
                    </div>

                    <!-- BAYAR SEKARANG -->
                    <button
                      v-else-if="canPay(order)"
                      type="button"
                      @click="goToPayment(order)"
                      class="inline-flex items-center justify-center gap-2 rounded-xl bg-[#25764C] px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#1D603D] focus:outline-none focus:ring-4 focus:ring-[#25764C]/15"
                    >
                      <CreditCard class="h-4 w-4" />
                      Bayar Sekarang
                      <ArrowRight class="h-4 w-4" />
                    </button>

                    <!-- SIMULASI DEMO -->
                    <button
                      v-if="isDev && canPay(order)"
                      type="button"
                      :disabled="simulatingId !== null"
                      @click="simulatePayment(order)"
                      class="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-bold text-amber-700 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <RefreshCw
                        class="h-4 w-4"
                        :class="{
                          'animate-spin': simulatingId === order.id,
                        }"
                      />

                      {{
                        simulatingId === order.id
                          ? "Memproses Simulasi..."
                          : "Simulasi Demo"
                      }}
                    </button>

                    <!-- SUDAH LUNAS -->
                    <div
                      v-if="order.payment_status === 'paid'"
                      class="flex items-center justify-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700"
                    >
                      <CheckCircle2 class="h-4 w-4" />
                      Sudah Lunas
                    </div>

                    <!-- STATUS LAINNYA -->
                    <div
                      v-else-if="
                        order.status !== 'pending' &&
                        order.status !== 'rejected' &&
                        !canPay(order)
                      "
                      class="flex items-center justify-center gap-2 rounded-xl bg-neutral-100 px-4 py-3 text-xs font-semibold text-neutral-600"
                    >
                      <Clock3 class="h-4 w-4" />
                      {{ paymentLabel(order.payment_status) }}
                    </div>

                    <!-- LIHAT PROGRES -->
                    <button
                      v-if="order.payment_status === 'paid'"
                      type="button"
                      @click="goToProgress(order)"
                      class="inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-white px-4 py-3 text-sm font-semibold text-neutral-600 transition hover:border-[#25764C] hover:text-[#25764C]"
                    >
                      Lihat Progres
                      <ArrowRight class="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          </div>
        </template>
      </div>
    </div>
  </MainLayout>
</template>
