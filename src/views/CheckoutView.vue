<script setup>
import { ref, computed, onMounted, watch } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import {
  ImageOff,
  ShoppingBag,
  Package,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ReceiptText,
} from "lucide-vue-next";

import MainLayout from "../components/layouts/MainLayout.vue";
import api from "../services/api";
import { createOrder } from "../services/auth";
import { useCartStore } from "../stores/cart";
import { formatRupiah, imageUrl } from "../utils/format";

const route = useRoute();
const router = useRouter();
const cart = useCartStore();

const lines = ref([]);
const isLoading = ref(true);
const isSubmitting = ref(false);
const loadError = ref("");
const submitError = ref("");
const orderResult = ref(null);

// Cek apakah checkout secara eksplisit berasal dari keranjang,
// atau tidak ada product_id di URL tetapi keranjang berisi produk.
const fromCart = computed(() => {
  return (
    route.query.source === "cart" ||
    (!route.query.product_id && !route.query.id && cart.items.length > 0)
  );
});

// Total pembayaran
const total = computed(() => {
  return lines.value.reduce((sum, item) => {
    return sum + item.price * item.qty;
  }, 0);
});

// Jumlah seluruh produk
const totalItems = computed(() => {
  return lines.value.reduce((sum, item) => {
    return sum + item.qty;
  }, 0);
});

// Normalisasi data produk dari keranjang
function normalizeCartItem(item) {
  const product = item.product || item;

  return {
    id: Number(item.product_id ?? product.id ?? item.id),
    name: product.name ?? item.name ?? item.title ?? "Produk",
    price: Number(item.price ?? item.unit_price ?? product.price ?? 0),
    image:
      item.image ??
      item.image_url ??
      product.image ??
      product.image_url ??
      null,
    stock: Number(item.stock ?? product.stock ?? 0),
    qty: Number(item.qty ?? item.quantity ?? 1),
  };
}

// Memuat data checkout
async function load() {
  isLoading.value = true;
  loadError.value = "";
  submitError.value = "";
  orderResult.value = null;
  lines.value = [];

  try {
    // ==========================================
    // CHECKOUT DARI KERANJANG
    // ==========================================
    if (fromCart.value) {
      if (!cart.items || cart.items.length === 0) {
        loadError.value =
          "Keranjang masih kosong. Silakan pilih produk dari katalog.";

        return;
      }

      const cartLines = cart.items.map(normalizeCartItem);

      const invalidItem = cartLines.find((item) => {
        return (
          !Number.isInteger(item.id) ||
          item.id < 1 ||
          !item.name ||
          !Number.isFinite(item.price) ||
          item.price < 0 ||
          !Number.isInteger(item.qty) ||
          item.qty < 1
        );
      });

      if (invalidItem) {
        loadError.value =
          "Data produk di keranjang tidak valid. Silakan kembali ke katalog dan tambahkan produk lagi.";

        return;
      }

      // Periksa stok jika data stok tersedia.
      const outOfStock = cartLines.find((item) => {
        return item.stock > 0 && item.qty > item.stock;
      });

      if (outOfStock) {
        loadError.value = `Stok ${outOfStock.name} tidak mencukupi. Silakan sesuaikan jumlah produk.`;

        return;
      }

      lines.value = cartLines;
      return;
    }

    // ==========================================
    // CHECKOUT SATU PRODUK DARI KATALOG
    // ==========================================
    const id = Number(route.query.product_id ?? route.query.id);

    const qty = Number(route.query.quantity ?? 1);

    if (!Number.isInteger(id) || id < 1) {
      loadError.value =
        "Produk tidak ditemukan. Silakan pilih produk dari katalog atau masukkan produk ke keranjang.";

      return;
    }

    if (!Number.isInteger(qty) || qty < 1 || qty > 100) {
      loadError.value = "Jumlah produk harus antara 1 sampai 100.";

      return;
    }

    const response = await api.get(`/products/${id}`);

    const product =
      response.data?.data ?? response.data?.product ?? response.data;

    if (!product || !product.id) {
      loadError.value = "Produk tidak ditemukan atau sudah tidak tersedia.";

      return;
    }

    const stock = Number(product.stock);

    if (Number.isFinite(stock) && stock < qty) {
      loadError.value =
        "Stok produk tidak mencukupi. Silakan pilih jumlah yang tersedia.";

      return;
    }

    lines.value = [
      {
        id: Number(product.id),
        name: product.name,
        price: Number(product.price) || 0,
        image: product.image ?? null,
        stock: Number.isFinite(stock) ? stock : 0,
        qty,
      },
    ];
  } catch (error) {
    console.error("Gagal memuat checkout:", error);

    loadError.value =
      error.response?.status === 404
        ? "Produk tidak ditemukan atau sudah tidak tersedia."
        : error.response?.data?.message ||
          "Data checkout belum dapat dimuat. Silakan coba lagi.";
  } finally {
    isLoading.value = false;
  }
}

// Membuat pesanan
async function submitOrder() {
  if (!lines.value.length || isSubmitting.value || orderResult.value) {
    return;
  }

  submitError.value = "";
  isSubmitting.value = true;

  try {
    const items = lines.value.map((item) => ({
      product_id: item.id,
      quantity: item.qty,
    }));

    const result = await createOrder(items);

    const createdOrder = result.order ?? result.data?.order ?? null;

    if (!createdOrder?.id) {
      throw new Error(
        "Pesanan mungkin sudah dikirim, tetapi respons server tidak valid. Periksa halaman Pesanan Saya sebelum mencoba kembali.",
      );
    }

    orderResult.value = createdOrder;

    // Kosongkan keranjang hanya jika checkout dari keranjang.
    if (fromCart.value) {
      cart.clear();
    }
  } catch (error) {
    console.error("Gagal membuat pesanan:", error);

    const status = error.response?.status;

    if (status === 401) {
      router.push({
        path: "/login",
        query: {
          redirect: route.fullPath,
        },
      });
    } else if (status === 419) {
      submitError.value =
        "Sesi keamanan berakhir. Muat ulang halaman, lalu coba kembali.";
    } else if (status === 422) {
      const errors = error.response?.data?.errors;

      submitError.value =
        errors?.items?.[0] ||
        Object.values(errors || {}).flat()[0] ||
        error.response?.data?.message ||
        "Produk tidak valid atau stok tidak mencukupi.";
    } else {
      submitError.value =
        error.response?.data?.message ||
        error.message ||
        "Pesanan gagal dibuat. Silakan coba kembali.";
    }
  } finally {
    isSubmitting.value = false;
  }
}

onMounted(load);

// Muat ulang ketika parameter URL berubah.
watch(
  () => [
    route.query.source,
    route.query.product_id,
    route.query.id,
    route.query.quantity,
  ],
  () => load(),
);
</script>

<template>
  <MainLayout>
    <section class="min-h-screen bg-[#F7F9F7]">
      <div class="mx-auto max-w-7xl space-y-7 px-4 py-8 sm:px-6 lg:px-8">
        <!-- HEADER -->
        <div>
          <div
            class="mb-2 flex items-center gap-2 text-xs font-medium text-neutral-400"
          >
            <RouterLink to="/products" class="transition hover:text-[#25764C]">
              Katalog
            </RouterLink>

            <span>/</span>

            <span class="text-[#25764C]"> Checkout </span>
          </div>

          <h1
            class="text-2xl font-extrabold tracking-tight text-[#202532] sm:text-3xl"
          >
            Checkout Pesanan
          </h1>

          <p class="mt-2 text-sm leading-6 text-neutral-500 sm:text-base">
            Periksa produk dan jumlah pesanan sebelum melanjutkan pemesanan.
          </p>
        </div>

        <!-- LOADING -->
        <div
          v-if="isLoading"
          class="rounded-3xl border border-neutral-200 bg-white p-12 text-center shadow-sm"
        >
          <div
            class="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F0F7F2] text-[#25764C]"
          >
            <RefreshCw class="h-6 w-6 animate-spin" />
          </div>

          <p class="text-sm font-semibold text-neutral-600">
            Memuat data checkout...
          </p>

          <p class="mt-1 text-xs text-neutral-400">Mohon tunggu sebentar.</p>
        </div>

        <!-- ERROR MEMUAT PRODUK -->
        <div
          v-else-if="loadError"
          role="alert"
          class="rounded-3xl border border-neutral-200 bg-white px-6 py-12 text-center shadow-sm sm:px-10"
        >
          <div
            class="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-600"
          >
            <ShoppingBag class="h-8 w-8" />
          </div>

          <h2 class="mt-5 text-lg font-bold text-[#202532]">
            Checkout Belum Tersedia
          </h2>

          <p class="mx-auto mt-2 max-w-lg text-sm leading-6 text-neutral-500">
            {{ loadError }}
          </p>

          <RouterLink
            to="/products"
            class="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-[#25764C] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#1D603D]"
          >
            <ArrowLeft class="h-4 w-4" />
            Kembali ke Katalog
          </RouterLink>
        </div>

        <!-- CHECKOUT BERHASIL -->
        <div
          v-else-if="orderResult"
          class="mx-auto max-w-2xl rounded-3xl border border-neutral-200 bg-white px-6 py-12 text-center shadow-sm sm:px-10"
        >
          <div
            class="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-emerald-50 text-emerald-600"
          >
            <CheckCircle2 class="h-10 w-10" />
          </div>

          <h2 class="mt-6 text-2xl font-extrabold text-[#202532]">
            Pesanan Berhasil Dibuat!
          </h2>

          <p class="mx-auto mt-2 max-w-md text-sm leading-6 text-neutral-500">
            Terima kasih telah melakukan pemesanan. Pesanan kamu akan diperiksa
            dan menunggu persetujuan guru.
          </p>

          <div
            class="mt-7 rounded-2xl border border-neutral-200 bg-[#F8FAF8] p-5 text-left"
          >
            <div
              class="flex items-center gap-2 text-sm font-bold text-neutral-700"
            >
              <ReceiptText class="h-4 w-4 text-[#25764C]" />
              Detail Pesanan
            </div>

            <div
              class="mt-4 flex items-center justify-between gap-4 border-b border-neutral-200 pb-3"
            >
              <span class="text-sm text-neutral-500"> Nomor Pesanan </span>

              <span
                class="break-all text-right text-sm font-bold text-[#202532]"
              >
                {{ orderResult.order_number || `#${orderResult.id}` }}
              </span>
            </div>

            <div class="mt-3 flex items-center justify-between gap-4">
              <span class="text-sm text-neutral-500"> Status Pesanan </span>

              <span
                class="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700"
              >
                {{ orderResult.status || "pending" }}
              </span>
            </div>

            <div
              class="mt-4 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800"
            >
              Pembayaran belum dapat dilakukan sebelum guru menyetujui pesanan
              kamu.
            </div>
          </div>

          <div class="mt-7 flex flex-col gap-3 sm:flex-row">
            <RouterLink
              to="/orders"
              class="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#25764C] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#1D603D]"
            >
              Lihat Pesanan Saya
              <Package class="h-4 w-4" />
            </RouterLink>

            <RouterLink
              to="/products"
              class="flex flex-1 items-center justify-center rounded-xl border border-neutral-200 bg-white px-5 py-3 text-sm font-bold text-neutral-700 transition hover:bg-neutral-50"
            >
              Kembali ke Katalog
            </RouterLink>
          </div>
        </div>

        <!-- ISI CHECKOUT -->
        <div
          v-else-if="lines.length"
          class="flex flex-col items-start gap-6 lg:flex-row"
        >
          <!-- DAFTAR PRODUK -->
          <div
            class="min-w-0 flex-1 overflow-hidden rounded-3xl border border-neutral-200 bg-white shadow-sm"
          >
            <div
              class="flex items-center justify-between border-b border-neutral-100 px-5 py-5 sm:px-6"
            >
              <div>
                <h2 class="text-base font-extrabold text-[#202532]">
                  Ringkasan Produk
                </h2>

                <p class="mt-1 text-xs text-neutral-400">
                  {{ lines.length }} jenis produk · {{ totalItems }} unit
                </p>
              </div>

              <div
                class="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F0F7F2] text-[#25764C]"
              >
                <ShoppingBag class="h-5 w-5" />
              </div>
            </div>

            <ul class="divide-y divide-neutral-100">
              <li
                v-for="item in lines"
                :key="item.id"
                class="flex gap-4 p-5 sm:px-6 sm:py-6"
              >
                <!-- GAMBAR -->
                <div
                  class="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-neutral-100 sm:h-28 sm:w-28"
                >
                  <img
                    v-if="imageUrl(item.image)"
                    :src="imageUrl(item.image)"
                    :alt="item.name"
                    class="absolute inset-0 h-full w-full object-cover"
                  />

                  <div
                    v-else
                    class="flex h-full w-full items-center justify-center text-neutral-400"
                  >
                    <ImageOff class="h-7 w-7" />
                  </div>
                </div>

                <!-- DETAIL PRODUK -->
                <div class="flex min-w-0 flex-1 flex-col">
                  <p
                    class="line-clamp-2 text-sm font-bold leading-snug text-[#202532] sm:text-base"
                  >
                    {{ item.name }}
                  </p>

                  <p class="mt-2 text-xs text-neutral-500">
                    {{ formatRupiah(item.price) }}
                    <span class="mx-1">×</span>
                    {{ item.qty }} unit
                  </p>

                  <div
                    class="mt-auto flex items-center justify-between gap-3 pt-3"
                  >
                    <span class="text-xs text-neutral-400"> Subtotal </span>

                    <span class="text-base font-extrabold text-[#25764C]">
                      {{ formatRupiah(item.price * item.qty) }}
                    </span>
                  </div>
                </div>
              </li>
            </ul>

            <div
              class="border-t border-neutral-100 bg-[#FAFBFA] px-5 py-4 sm:px-6"
            >
              <RouterLink
                to="/products"
                class="inline-flex items-center gap-2 text-sm font-semibold text-[#25764C] transition hover:text-[#1D603D]"
              >
                <ArrowLeft class="h-4 w-4" />
                Tambah produk lainnya
              </RouterLink>
            </div>
          </div>

          <!-- RINGKASAN PEMBAYARAN -->
          <aside
            class="w-full rounded-3xl border border-neutral-200 bg-white p-5 shadow-sm lg:sticky lg:top-6 lg:w-[350px] lg:shrink-0 sm:p-6"
          >
            <div class="flex items-center gap-3">
              <div
                class="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F0F7F2] text-[#25764C]"
              >
                <ReceiptText class="h-5 w-5" />
              </div>

              <div>
                <h2 class="text-base font-extrabold text-[#202532]">
                  Ringkasan Pesanan
                </h2>

                <p class="mt-1 text-xs text-neutral-400">
                  Periksa kembali pesanan kamu.
                </p>
              </div>
            </div>

            <!-- SUBTOTAL -->
            <div class="mt-7 space-y-4">
              <div class="flex items-center justify-between text-sm">
                <span class="text-neutral-500"> Jumlah produk </span>

                <span class="font-semibold text-neutral-800">
                  {{ totalItems }} unit
                </span>
              </div>

              <div class="flex items-center justify-between text-sm">
                <span class="text-neutral-500"> Subtotal produk </span>

                <span class="font-semibold text-neutral-800">
                  {{ formatRupiah(total) }}
                </span>
              </div>

              <div class="border-t border-dashed border-neutral-200 pt-4">
                <div class="flex items-center justify-between gap-3">
                  <span class="text-sm font-bold text-[#202532]">
                    Total Pesanan
                  </span>

                  <span class="text-xl font-extrabold text-[#25764C]">
                    {{ formatRupiah(total) }}
                  </span>
                </div>
              </div>
            </div>

            <!-- INFORMASI PERSETUJUAN -->
            <div
              class="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4"
            >
              <div class="flex items-start gap-3">
                <AlertCircle class="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />

                <div>
                  <p class="text-xs font-bold text-amber-800">
                    Informasi Pemesanan
                  </p>

                  <p class="mt-1 text-xs leading-5 text-amber-700">
                    Pesanan akan dikirim kepada guru untuk diperiksa. Pembayaran
                    baru dapat dilakukan setelah pesanan disetujui.
                  </p>
                </div>
              </div>
            </div>

            <!-- ERROR SUBMIT -->
            <div
              v-if="submitError"
              role="alert"
              class="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-5 text-red-700"
            >
              {{ submitError }}
            </div>

            <!-- TOMBOL BUAT PESANAN -->
            <button
              type="button"
              :disabled="isSubmitting || !lines.length"
              @click="submitOrder"
              class="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#25764C] px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#1D603D] focus:outline-none focus:ring-4 focus:ring-[#25764C]/15 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw v-if="isSubmitting" class="h-4 w-4 animate-spin" />

              <CheckCircle2 v-else class="h-4 w-4" />

              {{ isSubmitting ? "Memproses Pesanan..." : "Buat Pesanan" }}
            </button>

            <p class="mt-3 text-center text-[11px] leading-5 text-neutral-400">
              Dengan melanjutkan, kamu mengirimkan pesanan untuk diperiksa oleh
              guru.
            </p>
          </aside>
        </div>
      </div>
    </section>
  </MainLayout>
</template>
