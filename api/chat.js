const MODES = {
  ringkas: "Buat ringkasan materi dalam 1 paragraf pendek, lalu 5 poin penting.",
  soal: "Buat 5 soal latihan pilihan ganda (A-D) dari materi, lalu kunci jawaban di bagian akhir.",
  jelaskan: "Jelaskan materi dengan bahasa sederhana seperti ke mahasiswa baru, beri 1 contoh nyata."
};
const SYSTEM = "Kamu asisten belajar mahasiswa. Jawab dalam bahasa Indonesia, hanya berdasarkan materi yang diberikan. Jika materi kurang jelas, katakan apa adanya. Tulis teks biasa tanpa simbol markdown.";

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Gunakan metode POST." });
  const { materi, mode } = req.body || {};
  if (typeof materi !== "string" || materi.trim().length < 30)
    return res.status(400).json({ error: "Materi minimal 30 karakter." });
  if (materi.length > 8000) return res.status(400).json({ error: "Materi maksimal 8000 karakter." });
  const { OPENROUTER_API_KEY: key, OPENROUTER_MODEL: model } = process.env;
  if (!key || !model) return res.status(500).json({ error: "Environment Variables belum diisi." });

  try {
    const r = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: SYSTEM },
          { role: "user", content: `${Object.hasOwn(MODES, mode) ? MODES[mode] : MODES.ringkas}\n\nMATERI:\n${materi}` }
        ]
      }),
      signal: AbortSignal.timeout(55000)
    });
    const data = await r.json();
    const hasil = data.choices?.[0]?.message?.content;
    if (!r.ok || !hasil) {
      console.error(r.status, JSON.stringify(data));
      return res.status(502).json({ error: "Model AI sedang tidak tersedia. Coba lagi atau ganti model." });
    }
    res.status(200).json({ hasil });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Gagal menghubungi AI. Coba lagi." });
  }
};
