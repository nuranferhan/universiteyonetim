const express = require('express');
const router = express.Router();
const { sql, poolPromise } = require('../config/database');

// Öğrenci profil bilgileri
router.get('/profil/:id', async (req, res) => {
  try {
    const pool = await poolPromise;
    const { id } = req.params;
    
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query(`
        SELECT o.*, b.bolum_adi, b.fakulte
        FROM Ogrenci o
        LEFT JOIN Bolum b ON o.bolum_id = b.bolum_id
        WHERE o.ogrenci_id = @id
      `);
    
    res.json({ success: true, data: result.recordset[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Öğrencinin aldığı dersler 
router.get('/dersler/:id', async (req, res) => {
  try {
    const pool = await poolPromise;
    const { id } = req.params;
    
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query(`
        SELECT dk.*, d.ders_adi, d.ders_kodu, d.kredi,
          CONCAT(og.unvan, ' ', og.ad, ' ', og.soyad) as ogretmen_adi
        FROM DersKayit dk
        INNER JOIN Ders d ON dk.ders_id = d.ders_id
        LEFT JOIN OgretimGorevlisi og ON d.ogretmen_id = og.ogretmen_id
        WHERE dk.ogrenci_id = @id
        ORDER BY dk.akademik_yil DESC, dk.donem
      `);
    
    res.json({ success: true, data: result.recordset });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Öğrencinin notları
router.get('/notlar/:id', async (req, res) => {
  try {
    const pool = await poolPromise;
    const { id } = req.params;
    
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query(`
        SELECT n.*, d.ders_adi, d.ders_kodu, d.kredi
        FROM Notlar n
        INNER JOIN Ders d ON n.ders_id = d.ders_id
        WHERE n.ogrenci_id = @id
        ORDER BY n.akademik_yil DESC, n.donem
      `);
    
    res.json({ success: true, data: result.recordset });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Öğrencinin devamsızlık durumu
router.get('/devamsizlik/:id', async (req, res) => {
  try {
    const pool = await poolPromise;
    const { id } = req.params;
    
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query(`
        SELECT d.*, ders.ders_adi, ders.ders_kodu
        FROM Devamsizlik d
        INNER JOIN Ders ders ON d.ders_id = ders.ders_id
        WHERE d.ogrenci_id = @id
        ORDER BY d.devamsizlik_tarihi DESC
      `);
    
    res.json({ success: true, data: result.recordset });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Mevcut dersler ve kayıt durumu 
router.get('/mevcut-dersler/:id', async (req, res) => {
  try {
    const pool = await poolPromise;
    const { id } = req.params;
    
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query(`
        SELECT d.ders_id, d.ders_kodu, d.ders_adi, d.kredi,
          CONCAT(og.unvan, ' ', og.ad, ' ', og.soyad) as ogretmen_adi,
          CASE WHEN EXISTS (
            SELECT 1 FROM DersKayit dk 
            WHERE dk.ders_id = d.ders_id AND dk.ogrenci_id = @id
          ) THEN 1 ELSE 0 END as kayitli
        FROM Ders d
        LEFT JOIN OgretimGorevlisi og ON d.ogretmen_id = og.ogretmen_id
        ORDER BY d.ders_kodu
      `);
    
    res.json({ success: true, data: result.recordset });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Ders kayıt
router.post('/ders-kayit', async (req, res) => {
  try {
    const pool = await poolPromise;
    const { ogrenci_id, ders_id } = req.body;
    
    await pool.request()
      .input('ogrenci_id', sql.Int, ogrenci_id)
      .input('ders_id', sql.Int, ders_id)
      .input('akademik_yil', sql.VarChar, '2024-2025')
      .input('donem', sql.VarChar, 'Güz')
      .query(`
        INSERT INTO DersKayit (ogrenci_id, ders_id, akademik_yil, donem)
        VALUES (@ogrenci_id, @ders_id, @akademik_yil, @donem)
      `);
    
    res.json({ success: true, message: 'Derse başarıyla kayıt oldunuz!' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Dersten çıkış
router.delete('/ders-kayit/:ogrenci_id/:ders_id', async (req, res) => {
  try {
    const pool = await poolPromise;
    const { ogrenci_id, ders_id } = req.params;
    
    await pool.request()
      .input('ogrenci_id', sql.Int, ogrenci_id)
      .input('ders_id', sql.Int, ders_id)
      .query(`
        DELETE FROM DersKayit 
        WHERE ogrenci_id = @ogrenci_id AND ders_id = @ders_id
      `);
    
    res.json({ success: true, message: 'Dersten çıkış yapıldı!' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Öğrenci ders programı
router.get('/program/:id', async (req, res) => {
  try {
    const pool = await poolPromise;
    const { id } = req.params;
    
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query(`
        SELECT dp.*, d.ders_adi, 
          CONCAT(og.unvan, ' ', og.ad, ' ', og.soyad) as ogretmen_adi
        FROM DersKayit dk
        INNER JOIN DersProgrami dp ON dk.ders_id = dp.ders_id
        INNER JOIN Ders d ON dp.ders_id = d.ders_id
        INNER JOIN OgretimGorevlisi og ON dp.ogretmen_id = og.ogretmen_id
        WHERE dk.ogrenci_id = @id
        ORDER BY 
          CASE dp.gun
            WHEN 'Pazartesi' THEN 1
            WHEN 'Salı' THEN 2
            WHEN 'Çarşamba' THEN 3
            WHEN 'Perşembe' THEN 4
            WHEN 'Cuma' THEN 5
          END,
          dp.baslangic_saati
      `);
    
    res.json({ success: true, data: result.recordset });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Yaklaşan sınavlar
router.get('/sinavlar/:id', async (req, res) => {
  try {
    const pool = await poolPromise;
    const { id } = req.params;
    
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query(`
        SELECT s.*, d.ders_adi, d.ders_kodu
        FROM Sinav s
        INNER JOIN Ders d ON s.ders_id = d.ders_id
        INNER JOIN DersKayit dk ON d.ders_id = dk.ders_id
        WHERE dk.ogrenci_id = @id AND s.sinav_tarihi >= GETDATE()
        ORDER BY s.sinav_tarihi
      `);
    
    res.json({ success: true, data: result.recordset });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Öğrencinin TÜM sınavları (geçmiş ve gelecek)
router.get('/tum-sinavlar/:id', async (req, res) => {
  try {
    const pool = await poolPromise;
    const { id } = req.params;
    
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query(`
        SELECT s.*, d.ders_adi, d.ders_kodu,
          CONCAT(og.unvan, ' ', og.ad, ' ', og.soyad) as ogretmen_adi
        FROM Sinav s
        INNER JOIN Ders d ON s.ders_id = d.ders_id
        INNER JOIN DersKayit dk ON d.ders_id = dk.ders_id
        LEFT JOIN OgretimGorevlisi og ON d.ogretmen_id = og.ogretmen_id
        WHERE dk.ogrenci_id = @id
        ORDER BY s.sinav_tarihi DESC
      `);
    
    res.json({ success: true, data: result.recordset });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});


module.exports = router;