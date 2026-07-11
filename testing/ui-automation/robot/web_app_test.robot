*** Settings ***
Documentation     Robot Framework Test Suite: Campus Health Web App Automation (Selenium)
Library           SeleniumLibrary
Suite Teardown    Close All Browsers

*** Variables ***
${URL}            http://localhost:8081    # Sesuai port running Expo Web
${BROWSER}        Chrome
${STUDENT_EMAIL}  zanubadevintafanurelian@student.ac.id
${STUDENT_PASS}   password123
${ADMIN_EMAIL}    admin@umuka.ac.id
${ADMIN_PASS}     admin123

*** Test Cases ***
Demo E2E Layanan Kesehatan Kampus
    [Documentation]  Demo pengujian menyeluruh dari pendaftaran poli, diagnosis admin, hingga penghapusan riwayat
    Open Browser     ${URL}    ${BROWSER}
    Maximize Browser Window
    Set Selenium Speed    0.5 seconds

    # ==========================================
    # LANGKAH 1: MAHASISWA LOGIN
    # ==========================================
    Log To Console    \n[Mahasiswa] Melakukan Login...
    Wait Until Element Is Visible    xpath=//input[@placeholder="Enter email address"]    timeout=10
    Input Text       xpath=//input[@placeholder="Enter email address"]    ${STUDENT_EMAIL}
    Input Text       xpath=//input[@placeholder="Enter secure passcode"]   ${STUDENT_PASS}
    Click Element    xpath=//*[text()="LOGIN"]/ancestor::*[@tabindex="0"]

    # ==========================================
    # LANGKAH 2: PENDAFTARAN POLI (BOOKING)
    # ==========================================
    Log To Console    [Mahasiswa] Membuat Booking Baru di Poli Umum...
    Wait Until Page Contains    Welcome,    timeout=10
    Click Element    xpath=//*[text()="Poli Umum"]/ancestor::*[@tabindex="0"]
    
    Wait Until Element Is Visible    xpath=//textarea[@placeholder="Deskripsikan keluhan Anda..."]    timeout=10
    Input Text       xpath=//textarea[@placeholder="Deskripsikan keluhan Anda..."]    Sakit kepala berlebih dan demam sejak kemarin malam.
    Click Element    xpath=//*[text()="Buat Booking Layanan"]/ancestor::*[@tabindex="0"]

    # ==========================================
    # LANGKAH 3: VERIFIKASI RIWAYAT BOOKING (MENUNGGU)
    # ==========================================
    Log To Console    [Mahasiswa] Memverifikasi Riwayat Booking berstatus MENUNGGU...
    Wait Until Page Contains    LOG ID: #    timeout=10
    Page Should Contain         MENUNGGU
    Page Should Contain         Sakit kepala berlebih

    # ==========================================
    # LANGKAH 4: ADMIN LOGIN (RELOAD APLIKASI)
    # ==========================================
    Log To Console    [Admin] Melakukan Login...
    Go To            ${URL}
    Wait Until Element Is Visible    xpath=//input[@placeholder="Enter email address"]    timeout=10
    Input Text       xpath=//input[@placeholder="Enter email address"]    ${ADMIN_EMAIL}
    Input Text       xpath=//input[@placeholder="Enter secure passcode"]   ${ADMIN_PASS}
    Click Element    xpath=//*[text()="LOGIN"]/ancestor::*[@tabindex="0"]

    # ==========================================
    # LANGKAH 5: ADMIN MENULIS DIAGNOSIS & RESEP
    # ==========================================
    Log To Console    [Admin] Menyelesaikan Booking & Mengisi Data Medis...
    Wait Until Page Contains    MENUNGGU    timeout=10
    # Klik tombol Selesaikan Booking khusus untuk booking dengan keluhan mahasiswa tersebut
    Click Element    xpath=//*[contains(text(), "Sakit kepala berlebih")]/ancestor::*[contains(., "SELESAIKAN BOOKING")][1]//*[text()="SELESAIKAN BOOKING"]/ancestor::*[@tabindex="0"]
    
    # Isi modal form penyelesaian booking oleh admin
    Wait Until Element Is Visible    xpath=//input[@placeholder="Contoh: Flu, Demam, Infeksi Tenggorokan"]    timeout=5
    Input Text       xpath=//input[@placeholder="Contoh: Flu, Demam, Infeksi Tenggorokan"]    Migrain Ringan
    Input Text       xpath=//textarea[@placeholder="Deskripsi tambahan tentang kondisi pasien"]    Kurang istirahat dan terlalu lama menatap layar komputer.
    Input Text       xpath=//input[@placeholder="Contoh: Paracetamol 500mg, Amoxicillin"]    Ibuprofen 400mg, Vitamin B Kompleks
    Input Text       xpath=//input[@placeholder="Contoh: 50000"]    35000
    
    # Ambil screenshot sebelum submit modal
    Capture Page Screenshot    admin_before_submit.png
    
    # Click button using JS events to bypass overlay intercept
    Execute Javascript    var el = document.evaluate('//*[contains(text(),"KONFIRMASI")]', document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue; if (el) { var btn = el.closest('[role="button"]') || el.parentElement; btn.click(); el.click(); }
    
    # Ambil screenshot setelah submit modal
    Sleep            2 seconds
    Capture Page Screenshot    admin_after_submit.png

    # ==========================================
    # LANGKAH 6: MAHASISWA VERIFIKASI STATUS SELESAI
    # ==========================================
    Log To Console    [Mahasiswa] Memverifikasi Status Booking berubah menjadi SELESAI...
    Go To            ${URL}
    Wait Until Element Is Visible    xpath=//input[@placeholder="Enter email address"]    timeout=10
    Input Text       xpath=//input[@placeholder="Enter email address"]    ${STUDENT_EMAIL}
    Input Text       xpath=//input[@placeholder="Enter secure passcode"]   ${STUDENT_PASS}
    Click Element    xpath=//*[text()="LOGIN"]/ancestor::*[@tabindex="0"]
    
    Wait Until Page Contains    Welcome,    timeout=10
    Click Element    xpath=//*[text()="Riwayat Booking"]/ancestor::*[@tabindex="0"]
    
    # Verifikasi status SELESAI dan data diagnosis/obat dari admin
    Wait Until Page Contains    SELESAI    timeout=10
    Page Should Contain         Migrain Ringan
    Page Should Contain         Ibuprofen 400mg

    # ==========================================
    # LANGKAH 7: MAHASISWA MENGHAPUS RIWAYAT
    # ==========================================
    Log To Console    [Mahasiswa] Menghapus Riwayat Booking & Notifikasi...
    # Coba klik tombol back header React Navigation, jika tidak ada gunakan browser Go Back
    ${back_btn_exists}=  Run Keyword And Return Status  Page Should Contain Element  xpath=//*[@aria-label="Go back"]
    Run Keyword If  ${back_btn_exists}  Click Element  xpath=//*[@aria-label="Go back"]
    Run Keyword Unless  ${back_btn_exists}  Go Back
    Wait Until Page Contains    List Poli    timeout=10
    Click Element    xpath=//*[text()="Profile"]/ancestor::*[@tabindex="0"]
    
    Wait Until Element Is Visible    xpath=//*[text()="HAPUS SEMUA RIWAYAT"]/ancestor::*[@tabindex="0"]    timeout=10
    Click Element    xpath=//*[text()="HAPUS SEMUA RIWAYAT"]/ancestor::*[@tabindex="0"]

    # ==========================================
    # LANGKAH 8: VERIFIKASI RIWAYAT KOSONG
    # ==========================================
    Log To Console    [Mahasiswa] Memverifikasi Riwayat telah terhapus sepenuhnya...
    Click Element    xpath=//*[text()="BACK TO DASHBOARD"]/ancestor::*[@tabindex="0"]
    Wait Until Page Contains    List Poli    timeout=10
    Click Element    xpath=//*[text()="Riwayat Booking"]/ancestor::*[@tabindex="0"]
    
    Wait Until Page Contains    Belum ada riwayat booking    timeout=10
    Page Should Contain         Belum ada riwayat booking
    Log To Console    \nE2E Demo Uji Layanan Kesehatan Sukses 100%!\n

    [Teardown]    Close Browser
