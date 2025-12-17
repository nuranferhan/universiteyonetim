-- Veritabanı Oluştur
CREATE DATABASE UniversiteDB;
GO

USE UniversiteDB;
GO

-- Bölüm Tablosu
CREATE TABLE Bolum (
    bolum_id INT PRIMARY KEY IDENTITY(1,1),
    bolum_adi NVARCHAR(100) NOT NULL,
    fakulte NVARCHAR(100) NOT NULL,
    bolum_kodu NVARCHAR(20) UNIQUE NOT NULL
);

-- Öğrenci Tablosu
CREATE TABLE Ogrenci (
    ogrenci_id INT PRIMARY KEY IDENTITY(1,1),
    tc_no NVARCHAR(11) UNIQUE NOT NULL CHECK(LEN(tc_no) = 11),
    ogrenci_no NVARCHAR(20) UNIQUE NOT NULL,
    ad NVARCHAR(50) NOT NULL,
    soyad NVARCHAR(50) NOT NULL,
    dogum_tarihi DATE,
    cinsiyet NVARCHAR(1) CHECK(cinsiyet IN ('E', 'K')) NOT NULL,
    telefon NVARCHAR(15),
    email NVARCHAR(100) UNIQUE NOT NULL,
    sifre NVARCHAR(255) NOT NULL,
    adres NVARCHAR(255),
    kayit_tarihi DATE DEFAULT GETDATE(),
    ogrenim_seviyesi NVARCHAR(20) CHECK(ogrenim_seviyesi IN ('Lisans', 'Yüksek Lisans', 'Doktora')) DEFAULT 'Lisans',
    mezuniyet_tarihi DATE,
    bolum_id INT NOT NULL,
    FOREIGN KEY (bolum_id) REFERENCES Bolum(bolum_id)
);

-- Öğretim Görevlisi Tablosu
CREATE TABLE OgretimGorevlisi (
    ogretmen_id INT PRIMARY KEY IDENTITY(1,1),
    tc_no NVARCHAR(11) UNIQUE NOT NULL CHECK(LEN(tc_no) = 11),
    ad NVARCHAR(50) NOT NULL,
    soyad NVARCHAR(50) NOT NULL,
    unvan NVARCHAR(30) CHECK(unvan IN ('Profesör', 'Doçent', 'Dr. Öğr. Üyesi', 'Öğr. Gör.', 'Araş. Gör.')) NOT NULL,
    email NVARCHAR(100) UNIQUE NOT NULL,
    sifre NVARCHAR(255) NOT NULL,
    telefon NVARCHAR(15),
    ofis_no NVARCHAR(20),
    bolum_id INT NOT NULL,
    FOREIGN KEY (bolum_id) REFERENCES Bolum(bolum_id)
);

-- Ders Tablosu
CREATE TABLE Ders (
    ders_id INT PRIMARY KEY IDENTITY(1,1),
    ders_kodu NVARCHAR(20) UNIQUE NOT NULL,
    ders_adi NVARCHAR(100) NOT NULL,
    kredi INT NOT NULL CHECK (kredi > 0 AND kredi <= 10),
    teorik_saat INT DEFAULT 0,
    pratik_saat INT DEFAULT 0,
    ects INT,
    zorunlu_mu BIT DEFAULT 1,
    bolum_id INT NOT NULL,
    ogretmen_id INT NULL,
    FOREIGN KEY (bolum_id) REFERENCES Bolum(bolum_id),
    FOREIGN KEY (ogretmen_id) REFERENCES OgretimGorevlisi(ogretmen_id)
);

-- Ders Kayıt Tablosu
CREATE TABLE DersKayit (
    kayit_id INT PRIMARY KEY IDENTITY(1,1),
    ogrenci_id INT NOT NULL,
    ders_id INT NOT NULL,
    akademik_yil NVARCHAR(20) NOT NULL,
    donem NVARCHAR(10) CHECK(donem IN ('Güz', 'Bahar', 'Yaz')) NOT NULL,
    kontenjan INT DEFAULT 40,
    FOREIGN KEY (ogrenci_id) REFERENCES Ogrenci(ogrenci_id) ON DELETE CASCADE,
    FOREIGN KEY (ders_id) REFERENCES Ders(ders_id) ON DELETE CASCADE
);

-- Ders Programı Tablosu
CREATE TABLE DersProgrami (
    program_id INT PRIMARY KEY IDENTITY(1,1),
    ders_id INT NOT NULL,
    ogretmen_id INT NOT NULL,
    akademik_yil NVARCHAR(20) NOT NULL,
    donem NVARCHAR(10) CHECK(donem IN ('Güz', 'Bahar', 'Yaz')) NOT NULL,
    gun NVARCHAR(20) CHECK(gun IN ('Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma')) NOT NULL,
    baslangic_saati TIME NOT NULL,
    bitis_saati TIME NOT NULL,
    derslik NVARCHAR(20) NOT NULL,
    FOREIGN KEY (ders_id) REFERENCES Ders(ders_id) ON DELETE CASCADE,
    FOREIGN KEY (ogretmen_id) REFERENCES OgretimGorevlisi(ogretmen_id),
    UNIQUE (derslik, gun, baslangic_saati, akademik_yil, donem)
);

-- Sınav Tablosu
CREATE TABLE Sinav (
    sinav_id INT PRIMARY KEY IDENTITY(1,1),
    ders_id INT NOT NULL,
    sinav_turu NVARCHAR(20) CHECK(sinav_turu IN ('Vize', 'Final', 'Bütünleme', 'Kısa Sınav')) NOT NULL,
    sinav_tarihi DATETIME NOT NULL,
    sinav_suresi INT,
    sinav_yeri NVARCHAR(50),
    akademik_yil NVARCHAR(20) NOT NULL,
    donem NVARCHAR(10) CHECK(donem IN ('Güz', 'Bahar', 'Yaz')) NOT NULL,
    FOREIGN KEY (ders_id) REFERENCES Ders(ders_id) ON DELETE CASCADE
);

-- Devamsızlık Tablosu
CREATE TABLE Devamsizlik (
    devamsizlik_id INT PRIMARY KEY IDENTITY(1,1),
    ogrenci_id INT NOT NULL,
    ders_id INT NOT NULL,
    akademik_yil NVARCHAR(20) NOT NULL,
    donem NVARCHAR(10) CHECK(donem IN ('Güz', 'Bahar', 'Yaz')) NOT NULL,
    devamsizlik_tarihi DATE NOT NULL,
    FOREIGN KEY (ogrenci_id) REFERENCES Ogrenci(ogrenci_id) ON DELETE CASCADE,
    FOREIGN KEY (ders_id) REFERENCES Ders(ders_id) ON DELETE CASCADE
);

-- Fakülte Tablosu
CREATE TABLE Fakulte (
    fakulte_id INT PRIMARY KEY IDENTITY(1,1),
    fakulte_adi NVARCHAR(100) NOT NULL,
    fakulte_kodu NVARCHAR(20) UNIQUE NOT NULL,
    bolum NVARCHAR(100) NOT NULL,
    dekan NVARCHAR(100) NOT NULL,
    telefon NVARCHAR(15),
    email NVARCHAR(100) UNIQUE NOT NULL,
    adres NVARCHAR(255)
);

-- Notlar Tablosu
CREATE TABLE Notlar (
    not_id INT PRIMARY KEY IDENTITY(1,1),
    ders_id INT NOT NULL,
    ogrenci_id INT NOT NULL,
    ogretmen_id INT NOT NULL,
    akademik_yil NVARCHAR(20) NOT NULL,
    donem NVARCHAR(10) CHECK(donem IN ('Güz', 'Bahar', 'Yaz')) NOT NULL,
    vize_notu FLOAT CHECK (vize_notu >= 0 AND vize_notu <= 100),
    final_notu FLOAT CHECK (final_notu >= 0 AND final_notu <= 100),
    butunleme_notu FLOAT CHECK (butunleme_notu >= 0 AND butunleme_notu <= 100),
    basari_notu FLOAT CHECK (basari_notu >= 0 AND basari_notu <= 100),
    harf_notu NVARCHAR(2) CHECK(harf_notu IN ('AA', 'BA', 'BB', 'CB', 'CC', 'DC', 'DD', 'FD', 'FF')),
    FOREIGN KEY (ders_id) REFERENCES Ders(ders_id) ON DELETE CASCADE,
    FOREIGN KEY (ogrenci_id) REFERENCES Ogrenci(ogrenci_id),
    FOREIGN KEY (ogretmen_id) REFERENCES OgretimGorevlisi(ogretmen_id)
);

-- Derslik Tablosu
CREATE TABLE Derslik (
    derslik_id INT PRIMARY KEY IDENTITY(1,1),
    derslik_kodu NVARCHAR(20) UNIQUE NOT NULL,
    bina_adi NVARCHAR(50) NOT NULL,
    kat INT,
    kontenjan INT NOT NULL CHECK(kontenjan > 0),
    derslik_tipi NVARCHAR(30) CHECK(derslik_tipi IN ('Normal', 'Laboratuvar', 'Amfi', 'Atölye', 'Bilgisayar Lab', 'Konferans Salonu')) DEFAULT 'Normal'
);

GO

-- ============================================
-- STORED PROCEDURE: Başarı ve Harf Notu Hesaplama 
-- ============================================
CREATE PROCEDURE sp_HesaplaNotlar
    @not_id INT
AS
BEGIN
    BEGIN TRANSACTION;
    
    BEGIN TRY
        DECLARE @vize FLOAT, @final FLOAT, @butunleme FLOAT;
        DECLARE @basari FLOAT, @harf NVARCHAR(2);
        
        SELECT @vize = vize_notu, @final = final_notu, @butunleme = butunleme_notu
        FROM Notlar
        WHERE not_id = @not_id;
        
        IF @final IS NOT NULL AND @final < 30 AND @butunleme IS NOT NULL
        BEGIN
            SET @basari = (@vize * 0.4) + (@butunleme * 0.6);
        END
        ELSE IF @final IS NOT NULL AND @vize IS NOT NULL
        BEGIN
            SET @basari = (@vize * 0.4) + (@final * 0.6);
        END
        ELSE
        BEGIN
            SET @basari = NULL;
        END
        
        IF @basari IS NOT NULL
        BEGIN
            IF @basari >= 90 SET @harf = 'AA';
            ELSE IF @basari >= 85 SET @harf = 'BA';
            ELSE IF @basari >= 80 SET @harf = 'BB';
            ELSE IF @basari >= 75 SET @harf = 'CB';
            ELSE IF @basari >= 70 SET @harf = 'CC';
            ELSE IF @basari >= 65 SET @harf = 'DC';
            ELSE IF @basari >= 60 SET @harf = 'DD';
            ELSE IF @basari >= 50 SET @harf = 'FD';
            ELSE SET @harf = 'FF';
        END
        
        UPDATE Notlar
        SET basari_notu = @basari, harf_notu = @harf
        WHERE not_id = @not_id;
        
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        ROLLBACK TRANSACTION;
        THROW;
    END CATCH
END;
GO

-- ============================================
-- TRIGGER: Not girişi/güncelleme sonrası otomatik hesaplama
-- ============================================
CREATE TRIGGER trg_NotHesapla
ON Notlar
AFTER INSERT, UPDATE
AS
BEGIN
    DECLARE @not_id INT;
    SELECT @not_id = not_id FROM inserted;
    EXEC sp_HesaplaNotlar @not_id;
END;
GO

-- ============================================
-- UPDATE STORED PROCEDURES 
-- ============================================

-- Bölüm Güncelleme
CREATE PROCEDURE sp_UpdateBolum
    @bolum_id INT,
    @bolum_adi NVARCHAR(100),
    @fakulte NVARCHAR(100),
    @bolum_kodu NVARCHAR(20)
AS
BEGIN
    UPDATE Bolum
    SET bolum_adi = @bolum_adi,
        fakulte = @fakulte,
        bolum_kodu = @bolum_kodu
    WHERE bolum_id = @bolum_id;
END;
GO

-- Öğrenci Güncelleme
CREATE PROCEDURE sp_UpdateOgrenci
    @ogrenci_id INT,
    @tc_no NVARCHAR(11),
    @ogrenci_no NVARCHAR(20),
    @ad NVARCHAR(50),
    @soyad NVARCHAR(50),
    @dogum_tarihi DATE,
    @cinsiyet NVARCHAR(1),
    @telefon NVARCHAR(15),
    @email NVARCHAR(100),
    @adres NVARCHAR(255),
    @ogrenim_seviyesi NVARCHAR(20),
    @bolum_id INT
AS
BEGIN
    UPDATE Ogrenci
    SET tc_no = @tc_no,
        ogrenci_no = @ogrenci_no,
        ad = @ad,
        soyad = @soyad,
        dogum_tarihi = @dogum_tarihi,
        cinsiyet = @cinsiyet,
        telefon = @telefon,
        email = @email,
        adres = @adres,
        ogrenim_seviyesi = @ogrenim_seviyesi,
        bolum_id = @bolum_id
    WHERE ogrenci_id = @ogrenci_id;
END;
GO

-- Öğretim Görevlisi Güncelleme
CREATE PROCEDURE sp_UpdateOgretmen
    @ogretmen_id INT,
    @tc_no NVARCHAR(11),
    @ad NVARCHAR(50),
    @soyad NVARCHAR(50),
    @unvan NVARCHAR(30),
    @email NVARCHAR(100),
    @telefon NVARCHAR(15),
    @ofis_no NVARCHAR(20),
    @bolum_id INT
AS
BEGIN
    UPDATE OgretimGorevlisi
    SET tc_no = @tc_no,
        ad = @ad,
        soyad = @soyad,
        unvan = @unvan,
        email = @email,
        telefon = @telefon,
        ofis_no = @ofis_no,
        bolum_id = @bolum_id
    WHERE ogretmen_id = @ogretmen_id;
END;
GO

-- Ders Güncelleme
CREATE PROCEDURE sp_UpdateDers
    @ders_id INT,
    @ders_kodu NVARCHAR(20),
    @ders_adi NVARCHAR(100),
    @kredi INT,
    @teorik_saat INT,
    @pratik_saat INT,
    @ects INT,
    @zorunlu_mu BIT,
    @bolum_id INT,
    @ogretmen_id INT
AS
BEGIN
    UPDATE Ders
    SET ders_kodu = @ders_kodu,
        ders_adi = @ders_adi,
        kredi = @kredi,
        teorik_saat = @teorik_saat,
        pratik_saat = @pratik_saat,
        ects = @ects,
        zorunlu_mu = @zorunlu_mu,
        bolum_id = @bolum_id,
        ogretmen_id = @ogretmen_id
    WHERE ders_id = @ders_id;
END;
GO

-- Derslik Güncelleme
CREATE PROCEDURE sp_UpdateDerslik
    @derslik_id INT,
    @derslik_kodu NVARCHAR(20),
    @bina_adi NVARCHAR(50),
    @kat INT,
    @kontenjan INT,
    @derslik_tipi NVARCHAR(30)
AS
BEGIN
    UPDATE Derslik
    SET derslik_kodu = @derslik_kodu,
        bina_adi = @bina_adi,
        kat = @kat,
        kontenjan = @kontenjan,
        derslik_tipi = @derslik_tipi
    WHERE derslik_id = @derslik_id;
END;
GO

-- Sınav Güncelleme
CREATE PROCEDURE sp_UpdateSinav
    @sinav_id INT,
    @ders_id INT,
    @sinav_turu NVARCHAR(20),
    @sinav_tarihi DATETIME,
    @sinav_suresi INT,
    @sinav_yeri NVARCHAR(50),
    @akademik_yil NVARCHAR(20),
    @donem NVARCHAR(10)
AS
BEGIN
    UPDATE Sinav
    SET ders_id = @ders_id,
        sinav_turu = @sinav_turu,
        sinav_tarihi = @sinav_tarihi,
        sinav_suresi = @sinav_suresi,
        sinav_yeri = @sinav_yeri,
        akademik_yil = @akademik_yil,
        donem = @donem
    WHERE sinav_id = @sinav_id;
END;
GO

-- ============================================
-- COMPLEX QUERIES (JOIN, GROUP BY, HAVING, AGGREGATE)
-- ============================================

CREATE VIEW vw_OgrenciBasariIstatistikleri AS
SELECT 
    o.ogrenci_id,
    o.ogrenci_no,
    o.ad + ' ' + o.soyad AS ad_soyad,
    b.bolum_adi,
    COUNT(n.not_id) AS toplam_ders_sayisi,
    AVG(n.basari_notu) AS ortalama,
    MIN(n.basari_notu) AS en_dusuk_not,
    MAX(n.basari_notu) AS en_yuksek_not,
    SUM(CASE WHEN n.harf_notu IN ('AA', 'BA', 'BB', 'CB', 'CC', 'DC', 'DD') THEN 1 ELSE 0 END) AS gecilen_ders,
    SUM(CASE WHEN n.harf_notu IN ('FD', 'FF') THEN 1 ELSE 0 END) AS kalan_ders
FROM Ogrenci o
INNER JOIN Bolum b ON o.bolum_id = b.bolum_id
LEFT JOIN Notlar n ON o.ogrenci_id = n.ogrenci_id
GROUP BY o.ogrenci_id, o.ogrenci_no, o.ad, o.soyad, b.bolum_adi;
GO

CREATE VIEW vw_OgretmenDersYuku AS
SELECT 
    og.ogretmen_id,
    og.ad + ' ' + og.soyad AS ogretmen_adi,
    og.unvan,
    b.bolum_adi,
    COUNT(DISTINCT d.ders_id) AS verilen_ders_sayisi,
    COUNT(DISTINCT n.ogrenci_id) AS ogrenci_sayisi,
    AVG(n.basari_notu) AS sinif_ortalamasi,
    SUM(CASE WHEN n.harf_notu IN ('FD', 'FF') THEN 1 ELSE 0 END) AS kalan_ogrenci_sayisi
FROM OgretimGorevlisi og
INNER JOIN Bolum b ON og.bolum_id = b.bolum_id
LEFT JOIN Ders d ON og.ogretmen_id = d.ogretmen_id
LEFT JOIN Notlar n ON d.ders_id = n.ders_id AND n.ogretmen_id = og.ogretmen_id
GROUP BY og.ogretmen_id, og.ad, og.soyad, og.unvan, b.bolum_adi;
GO

CREATE VIEW vw_DersBasariAnalizi AS
SELECT 
    d.ders_id,
    d.ders_kodu,
    d.ders_adi,
    og.ad + ' ' + og.soyad AS ogretmen,
    COUNT(n.ogrenci_id) AS kayitli_ogrenci,
    AVG(n.vize_notu) AS vize_ortalama,
    AVG(n.final_notu) AS final_ortalama,
    AVG(n.basari_notu) AS genel_ortalama,
    SUM(CASE WHEN n.butunleme_notu IS NOT NULL THEN 1 ELSE 0 END) AS butunlemeye_kalan,
    CAST(SUM(CASE WHEN n.harf_notu IN ('FD', 'FF') THEN 1 ELSE 0 END) * 100.0 / COUNT(n.ogrenci_id) AS DECIMAL(5,2)) AS basarisizlik_orani
FROM Ders d
INNER JOIN OgretimGorevlisi og ON d.ogretmen_id = og.ogretmen_id
INNER JOIN Notlar n ON d.ders_id = n.ders_id
GROUP BY d.ders_id, d.ders_kodu, d.ders_adi, og.ad, og.soyad
HAVING COUNT(n.ogrenci_id) > 0;
GO

CREATE VIEW vw_BolumBasariAnalizi AS
SELECT 
    b.bolum_id,
    b.bolum_adi,
    b.fakulte,
    COUNT(DISTINCT o.ogrenci_id) AS toplam_ogrenci,
    COUNT(DISTINCT d.ders_id) AS ders_sayisi,
    AVG(n.basari_notu) AS bolum_ortalamasi,
    SUM(CASE WHEN n.harf_notu = 'AA' THEN 1 ELSE 0 END) AS AA_sayisi,
    SUM(CASE WHEN n.harf_notu IN ('FD', 'FF') THEN 1 ELSE 0 END) AS FF_sayisi
FROM Bolum b
INNER JOIN Ogrenci o ON b.bolum_id = o.bolum_id
INNER JOIN Notlar n ON o.ogrenci_id = n.ogrenci_id
INNER JOIN Ders d ON n.ders_id = d.ders_id
GROUP BY b.bolum_id, b.bolum_adi, b.fakulte
HAVING AVG(n.basari_notu) IS NOT NULL;
GO

CREATE VIEW vw_OgrenciSinavlari AS
SELECT 
    s.sinav_id,
    s.ders_id,
    d.ders_kodu,
    d.ders_adi,
    s.sinav_turu,
    s.sinav_tarihi,
    s.sinav_suresi,
    s.sinav_yeri,
    s.akademik_yil,
    s.donem,
    dk.ogrenci_id,
    CONCAT(og.unvan, ' ', og.ad, ' ', og.soyad) AS ogretmen_adi
FROM Sinav s
INNER JOIN Ders d ON s.ders_id = d.ders_id
INNER JOIN DersKayit dk ON d.ders_id = dk.ders_id
LEFT JOIN OgretimGorevlisi og ON d.ogretmen_id = og.ogretmen_id;
GO

CREATE VIEW vw_OgretmenSinavlari AS
SELECT 
    s.sinav_id,
    s.ders_id,
    d.ders_kodu,
    d.ders_adi,
    s.sinav_turu,
    s.sinav_tarihi,
    s.sinav_suresi,
    s.sinav_yeri,
    s.akademik_yil,
    s.donem,
    d.ogretmen_id,
    COUNT(DISTINCT dk.ogrenci_id) AS kayitli_ogrenci_sayisi
FROM Sinav s
INNER JOIN Ders d ON s.ders_id = d.ders_id
LEFT JOIN DersKayit dk ON d.ders_id = dk.ders_id
WHERE d.ogretmen_id IS NOT NULL
GROUP BY s.sinav_id, s.ders_id, d.ders_kodu, d.ders_adi, s.sinav_turu, 
         s.sinav_tarihi, s.sinav_suresi, s.sinav_yeri, s.akademik_yil, s.donem, d.ogretmen_id;
GO

-- ============================================
-- Örnek Veri Ekleme
-- ============================================

INSERT INTO Bolum (bolum_adi, fakulte, bolum_kodu) VALUES
('Bilgisayar Mühendisliği', 'Mühendislik Fakültesi', 'BM'),
('Elektrik-Elektronik Mühendisliği', 'Mühendislik Fakültesi', 'EEM'),
('Makine Mühendisliği', 'Mühendislik Fakültesi', 'MM'),
('İşletme', 'İktisadi ve İdari Bilimler Fakültesi', 'ISL'),
('İktisat', 'İktisadi ve İdari Bilimler Fakültesi', 'IKT');

INSERT INTO OgretimGorevlisi (tc_no, ad, soyad, unvan, email, sifre, telefon, ofis_no, bolum_id) VALUES
('12345678901', 'Mehmet', 'Kaya', 'Profesör', 'mehmet@universite.edu.tr', '$2b$10$rKvvQ8F8yB5Z9xqH5Y8zPO5qzQ5Z9xqH5Y8zPO5qzQ5Z9xqH5Y8zP', '555-0001', 'A-301', 1),
('12345678902', 'Fatma', 'Şahin', 'Doçent', 'fatma@universite.edu.tr', '$2b$10$rKvvQ8F8yB5Z9xqH5Y8zPO5qzQ5Z9xqH5Y8zPO5qzQ5Z9xqH5Y8zP', '555-0002', 'A-302', 1),
('12345678903', 'Ali', 'Yıldız', 'Dr. Öğr. Üyesi', 'ali@universite.edu.tr', '$2b$10$rKvvQ8F8yB5Z9xqH5Y8zPO5qzQ5Z9xqH5Y8zPO5qzQ5Z9xqH5Y8zP', '555-0003', 'B-201', 2),
('12345678904', 'Ayşe', 'Demir', 'Öğr. Gör.', 'ayse@universite.edu.tr', '$2b$10$rKvvQ8F8yB5Z9xqH5Y8zPO5qzQ5Z9xqH5Y8zPO5qzQ5Z9xqH5Y8zP', '555-0004', 'C-101', 4);

INSERT INTO Ogrenci (tc_no, ogrenci_no, ad, soyad, dogum_tarihi, cinsiyet, telefon, email, sifre, bolum_id) VALUES
('98765432101', '2021001', 'Ahmet', 'Yılmaz', '2003-05-15', 'E', '555-1001', 'ahmet@universite.edu.tr', '$2b$10$rKvvQ8F8yB5Z9xqH5Y8zPO5qzQ5Z9xqH5Y8zPO5qzQ5Z9xqH5Y8zP', 1),
('98765432102', '2021002', 'Ayşe', 'Demir', '2003-08-20', 'K', '555-1002', 'ayse.ogrenci@universite.edu.tr', '$2b$10$rKvvQ8F8yB5Z9xqH5Y8zPO5qzQ5Z9xqH5Y8zPO5qzQ5Z9xqH5Y8zP', 1),
('98765432103', '2021003', 'Mehmet', 'Çelik', '2003-03-10', 'E', '555-1003', 'mehmet.ogrenci@universite.edu.tr', '$2b$10$rKvvQ8F8yB5Z9xqH5Y8zPO5qzQ5Z9xqH5Y8zPO5qzQ5Z9xqH5Y8zP', 2),
('98765432104', '2021004', 'Zeynep', 'Aydın', '2003-11-25', 'K', '555-1004', 'zeynep@universite.edu.tr', '$2b$10$rKvvQ8F8yB5Z9xqH5Y8zPO5qzQ5Z9xqH5Y8zPO5qzQ5Z9xqH5Y8zP', 4);

INSERT INTO Ders (ders_kodu, ders_adi, kredi, teorik_saat, pratik_saat, ects, zorunlu_mu, bolum_id, ogretmen_id) VALUES
('BIL-201', 'Veri Yapıları ve Algoritmalar', 4, 3, 2, 6, 1, 1, 1),
('BIL-202', 'Veritabanı Yönetim Sistemleri', 3, 3, 0, 5, 1, 1, 2),
('BIL-301', 'İşletim Sistemleri', 4, 3, 2, 6, 1, 1, 1),
('EE-101', 'Devre Analizi', 4, 3, 2, 6, 1, 2, 3),
('ISL-201', 'Pazarlama İlkeleri', 3, 3, 0, 5, 1, 4, 4);

INSERT INTO DersKayit (ogrenci_id, ders_id, akademik_yil, donem) VALUES
(1, 1, '2024-2025', 'Güz'),
(1, 2, '2024-2025', 'Güz'),
(2, 1, '2024-2025', 'Güz'),
(2, 2, '2024-2025', 'Güz');

INSERT INTO DersProgrami (ders_id, ogretmen_id, akademik_yil, donem, gun, baslangic_saati, bitis_saati, derslik) VALUES
(1, 1, '2024-2025', 'Güz', 'Pazartesi', '09:00', '11:00', 'A-201'),
(2, 2, '2024-2025', 'Güz', 'Salı', '10:00', '12:00', 'B-105');

INSERT INTO Derslik (derslik_kodu, bina_adi, kat, kontenjan, derslik_tipi) VALUES
('A-201', 'A Blok', 2, 50, 'Normal'),
('B-105', 'B Blok', 1, 40, 'Bilgisayar Lab'),
('C-301', 'C Blok', 3, 100, 'Amfi');

INSERT INTO Notlar (ders_id, ogrenci_id, ogretmen_id, akademik_yil, donem, vize_notu, final_notu, butunleme_notu) VALUES
(1, 1, 1, '2024-2025', 'Güz', 75, 80, NULL),
(2, 1, 2, '2024-2025', 'Güz', 60, 25, 70),
(1, 2, 1, '2024-2025', 'Güz', 85, 90, NULL),
(2, 2, 2, '2024-2025', 'Güz', 50, 28, 55);

GO