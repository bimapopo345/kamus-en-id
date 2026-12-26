# Kamus Bahasa Inggris–Indonesia (English–Indonesian Dictionary)

Kamus **English → Indonesia** berbentuk JSON untuk pencarian kata langsung di aplikasi, bot Discord, bot Telegram, game, atau proyek web. Gunakan `kamus-en-id.json` untuk lookup cepat tanpa perlu menerjemahkan saat aplikasi berjalan.

```json
{
  "hello": "halo"
}
```

## Isi kamus

- **370.100 entri** dari daftar kata [dwyl/english-words](https://github.com/dwyl/english-words).
- Satu kata Inggris menjadi key dan glosarium Indonesia menjadi value.
- Bila ada beberapa arti umum, arti dipisahkan dengan titik koma.
- Terjemahan dibuat dengan model `freepi/deepseek-v4.1-flash`; kata tanpa konteks kalimat dapat memiliki arti lain.

## Pakai di JavaScript / Node.js

```js
const kamus = require("./kamus-en-id.json");

function cariArti(kata) {
  return kamus[kata.toLowerCase()] ?? null;
}

console.log(cariArti("hello")); // halo
```

## Pakai di Python

```python
import json

with open("kamus-en-id.json", encoding="utf-8") as file:
    kamus = json.load(file)

print(kamus.get("hello"))  # halo
```

## Berkas

| Berkas | Isi |
| --- | --- |
| `kamus-en-id.json` | Kamus Inggris ke Indonesia, siap dipakai untuk lookup |
| `words_dictionary.json` | Daftar kata Inggris dari proyek sumber |
| `words_alpha.txt` | Daftar kata yang hanya berisi huruf |
| `words.txt` | Daftar kata Inggris lengkap dari proyek sumber |

## Sumber dan lisensi

Daftar kata Inggris berasal dari [dwyl/english-words](https://github.com/dwyl/english-words). Berkas `LICENSE.md` dari proyek sumber tetap disertakan. README proyek sumber juga menyebut bahwa hak cipta daftar kata tetap berada pada sumber aslinya; periksa catatan tersebut sebelum memakai ulang daftar kata untuk kebutuhan tertentu.

## Kata kunci

Kamus bahasa Inggris Indonesia, kamus Inggris Indonesia JSON, kamus online offline, terjemahan kata Inggris ke Indonesia, English to Indonesian dictionary, English Indonesian word list, lookup kamus untuk bot, kamus JSON untuk JavaScript dan Python.
