# DolanJo

Rekomendasi tempat wisata Yogyakarta: daftar dan peta berdampingan, skor kecocokan yang bisa dijelaskan, dan penyusun rencana per hari.

## Menjalankan

```
npm install
npm start
```

Tanpa konfigurasi apa pun, skor dihitung di browser. Variabel berikut opsional (tulis di `.env.local`):

| Variabel | Kegunaan |
| --- | --- |
| `REACT_APP_API_URL` | Alamat backend Flask (`functions/app.py`). Bila diisi, hasil cosine similarity ikut menentukan skor. Bila server gagal, aplikasi kembali ke skor lokal. |
| `REACT_APP_PLACES_URL` | Alamat API yang mengembalikan data tempat, pengganti `public/data/places.json`. |
| `REACT_APP_TRENDING_URL` | Alamat pengganti `public/data/trending.json`. |
| `REACT_APP_OSM` | Isi `off` untuk mematikan tempat tambahan dari OpenStreetMap. |
| `REACT_APP_TILE_URL` | URL tile peta. Bawaannya server umum OpenStreetMap, yang hanya cocok untuk trafik kecil. |
| `REACT_APP_TILE_ATTRIBUTION` | Atribusi untuk tile di atas. |

## Data tempat wisata

Data dimuat saat aplikasi dibuka, dari dua sumber:

1. `public/data/places.json`, dataset utama. Tambahkan objek baru untuk menambah tempat; kode tidak perlu diubah. Hanya empat isian yang wajib:

   ```json
   { "id": 145, "nama": "Pantai Contoh", "lat": -8.1, "lng": 110.5 }
   ```

   Isian opsional ada di `src/data/record.ts`. Harga, jam, atau rating yang kosong tampil sebagai belum diketahui.
2. OpenStreetMap, lewat Overpass API, dengan foto dari Wikimedia Commons. Hasilnya disimpan di browser selama 7 hari. Tempat yang sudah ada di dataset utama tidak ditampilkan dua kali. Untuk memperluas wilayah, tambahkan entri di `REGIONS` pada `src/services/openStreetMap.ts`.

## Top 10, Lagi hits, dan Event

- **Top 10** (`src/services/popularity.ts`) mengurutkan tempat menurut kunjungan artikel Wikipedia berbahasa Indonesia selama 7 hari terakhir. Ini ukuran minat, bukan jumlah pengunjung. Isi `wikipedia` dengan judul artikel di `places.json` supaya sebuah tempat ikut diperingkat. Disimpan 12 jam.
- **Lagi hits** (`src/services/trending.ts`) membaca `public/data/trending.json`: kafe, tempat makan, dan spot foto yang masuk daftar rekomendasi media. Urutannya dari jumlah media yang memuatnya, dengan bobot artikel yang berkurang separuh tiap 60 hari; artikel di atas satu tahun tidak dihitung. Ini bukan jumlah unggahan Instagram atau TikTok, karena keduanya tidak membuka data itu.

  Berkasnya diperbarui otomatis setiap Senin dini hari oleh GitHub Actions (`.github/workflows/update-trending.yml`), yang meng-commit hasilnya ke branch utama. Bila sumbernya gagal dibaca, data lama dibiarkan. Untuk memperbarui sekarang juga, tekan "Run workflow" di tab Actions atau jalankan `npm run update:trending`. Kanal dan artikel yang dibaca diatur di awal `scripts/update-trending.mjs`.
- **Event** (`src/services/events.ts`) dibaca dari situs resmi Visiting Jogja. Tanggal diambil dari judul, misalnya "(6-8 November 2026)"; post tanpa tanggal dilewati. Disimpan 3 jam.

## Struktur

| Folder | Isi |
| --- | --- |
| `src/pages/ExplorePage.tsx` | Menyatukan state pencarian, peta, detail, dan rencana |
| `src/components/explore` | Bar atas, rail kategori, kartu, peta, filter, bottom sheet |
| `src/components/detail`, `trip`, `quiz` | Drawer destinasi, rencana perjalanan, kuis selera |
| `src/lib` | Logika murni: skor, filter, jarak dan rute, format |
| `src/services` | Backend rekomendasi, pemuatan data tempat, dan OpenStreetMap |
| `src/data` | Mengubah data mentah menjadi `Place` dan menggabungkan sumber |
| `src/data/mock/social.ts` | **Data contoh** rating dan ulasan, ganti sebelum rilis |

---

# Getting Started with Create React App

This project was bootstrapped with [Create React App](https://github.com/facebook/create-react-app).

## Available Scripts

In the project directory, you can run:

### `npm start`

Runs the app in the development mode.\
Open [http://localhost:3000](http://localhost:3000) to view it in your browser.

The page will reload when you make changes.\
You may also see any lint errors in the console.

### `npm test`

Launches the test runner in the interactive watch mode.\
See the section about [running tests](https://facebook.github.io/create-react-app/docs/running-tests) for more information.

### `npm run build`

Builds the app for production to the `build` folder.\
It correctly bundles React in production mode and optimizes the build for the best performance.

The build is minified and the filenames include the hashes.\
Your app is ready to be deployed!

See the section about [deployment](https://facebook.github.io/create-react-app/docs/deployment) for more information.

### `npm run eject`

**Note: this is a one-way operation. Once you `eject`, you can't go back!**

If you aren't satisfied with the build tool and configuration choices, you can `eject` at any time. This command will remove the single build dependency from your project.

Instead, it will copy all the configuration files and the transitive dependencies (webpack, Babel, ESLint, etc) right into your project so you have full control over them. All of the commands except `eject` will still work, but they will point to the copied scripts so you can tweak them. At this point you're on your own.

You don't have to ever use `eject`. The curated feature set is suitable for small and middle deployments, and you shouldn't feel obligated to use this feature. However we understand that this tool wouldn't be useful if you couldn't customize it when you are ready for it.

## Learn More

You can learn more in the [Create React App documentation](https://facebook.github.io/create-react-app/docs/getting-started).

To learn React, check out the [React documentation](https://reactjs.org/).

### Code Splitting

This section has moved here: [https://facebook.github.io/create-react-app/docs/code-splitting](https://facebook.github.io/create-react-app/docs/code-splitting)

### Analyzing the Bundle Size

This section has moved here: [https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size](https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size)

### Making a Progressive Web App

This section has moved here: [https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app](https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app)

### Advanced Configuration

This section has moved here: [https://facebook.github.io/create-react-app/docs/advanced-configuration](https://facebook.github.io/create-react-app/docs/advanced-configuration)

### Deployment

This section has moved here: [https://facebook.github.io/create-react-app/docs/deployment](https://facebook.github.io/create-react-app/docs/deployment)

### `npm run build` fails to minify

This section has moved here: [https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify](https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify)
