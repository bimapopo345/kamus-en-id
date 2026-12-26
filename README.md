# Kamus Bahasa Inggris–Indonesia (English–Indonesian Dictionary)

Kamus **English → Indonesia** berbentuk JSON untuk pencarian kata langsung di aplikasi, bot Discord, bot Telegram, game, atau proyek web. Gunakan `kamus-en-id.json` untuk lookup tanpa menerjemahkan saat aplikasi berjalan.

```json
{
  "hello": "halo"
}
```

## Isi kamus

- **370.100 entri** berdasarkan daftar kata [dwyl/english-words](https://github.com/dwyl/english-words).
- Kata Inggris sebagai key dan glosarium Indonesia sebagai value.
- Beberapa arti umum dipisahkan dengan titik koma.
- Terjemahan kata tanpa konteks kalimat dapat memiliki arti lain.

## Pakai di JavaScript / Node.js

```js
const kamus = require("./kamus-en-id.json");
console.log(kamus["hello"]); // halo
```

## Pakai di Python

```python
import json

with open("kamus-en-id.json", encoding="utf-8") as file:
    kamus = json.load(file)

print(kamus.get("hello"))  # halo
```

## Buat ulang atau lanjutkan terjemahan

Skrip `translate_dictionary.mjs` memakai Node.js 20+ dan API OpenAI-compatible. Isi alamat API dan key melalui environment variable; key tidak perlu ditulis ke file.

```powershell
$env:ENID_BASE_URL = 'https://alamat-api/v1'
$env:ENID_API_KEY = 'API_KEY'
$env:ENID_MODEL = 'freepi/deepseek-v4.1-flash'
$env:ENID_CONCURRENCY = '40'
$env:ENID_BATCH_SIZE = '50'
node .\translate_dictionary.mjs
```

Skrip membaca `words_dictionary.json`, menyimpan checkpoint ke `checkpoint_en_id.json`, dan membuat `kamus-en-id.json`. Jalankan ulang untuk melanjutkan setelah koneksi terputus.

## Sumber dan lisensi

Daftar kata berasal dari [dwyl/english-words](https://github.com/dwyl/english-words). Berkas `LICENSE.md` dari proyek sumber tetap disertakan. README proyek sumber menyebut bahwa hak cipta daftar kata tetap berada pada sumber aslinya; periksa catatan tersebut sebelum memakai ulang daftar kata untuk kebutuhan tertentu.

## Kata kunci

Kamus bahasa Inggris Indonesia, kamus Inggris Indonesia JSON, kamus online offline, terjemahan kata Inggris ke Indonesia, English to Indonesian dictionary, English Indonesian word list, lookup kamus untuk bot, kamus JSON untuk JavaScript dan Python.
