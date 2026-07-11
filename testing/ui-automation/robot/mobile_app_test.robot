*** Settings ***
Documentation     Robot Framework Test Suite: Campus Health Mobile App Automation
Library           AppiumLibrary

*** Variables ***
${REMOTE_URL}           http://localhost:4723/wd/hub
${PLATFORM_NAME}        Android
${DEVICE_NAME}          Android Emulator
${APP_PACKAGE}          com.anonymous.campushealthmobileapp
${APP_ACTIVITY}         .MainActivity
${APP_PATH}             ./mobile-app/build/app-release.apk

*** Test Cases ***
Skenario Login Mahasiswa UMUKA
    [Documentation]  Menguji alur login mahasiswa dan masuk dashboard secara langsung
    Open Application  ${REMOTE_URL}  platformName=${PLATFORM_NAME}  deviceName=${DEVICE_NAME}  app=${APP_PATH}  appPackage=${APP_PACKAGE}  appActivity=${APP_ACTIVITY}  autoGrantPermissions=true
    
    # Tunggu input email muncul dan isi email mahasiswa
    Wait Until Element Is Visible  xpath=//android.widget.EditText[contains(@text, "email")]  timeout=10
    Input Text  xpath=//android.widget.EditText[contains(@text, "email")]  zanubadevintafanurelian@student.ac.id
    
    # Isi password
    Input Text  xpath=//android.widget.EditText[@password="true"]  password123
    
    # Klik tombol login
    Click Element  xpath=//android.widget.TextView[@text="LOGIN"]
    
    # Pastikan dashboard mahasiswa tampil
    Wait Until Element Is Visible  xpath=//android.widget.TextView[@text="DASHBOARD KESEHATAN"]  timeout=10
    Element Should Be Visible  xpath=//android.widget.TextView[@text="DASHBOARD KESEHATAN"]
    
    [Teardown]  Close Application

Skenario Login Admin UMUKA
    [Documentation]  Menguji alur login admin dan masuk dashboard admin kelola booking
    Open Application  ${REMOTE_URL}  platformName=${PLATFORM_NAME}  deviceName=${DEVICE_NAME}  app=${APP_PATH}  appPackage=${APP_PACKAGE}  appActivity=${APP_ACTIVITY}  autoGrantPermissions=true
    
    # Tunggu input email muncul dan isi email admin
    Wait Until Element Is Visible  xpath=//android.widget.EditText[contains(@text, "email")]  timeout=10
    Input Text  xpath=//android.widget.EditText[contains(@text, "email")]  admin@umuka.ac.id
    
    # Isi password admin
    Input Text  xpath=//android.widget.EditText[@password="true"]  admin123
    
    # Klik tombol login
    Click Element  xpath=//android.widget.TextView[@text="LOGIN"]
    
    # Pastikan statistik booking admin tampil (sebagai verifikasi halaman AdminBookingScreen)
    Wait Until Element Is Visible  xpath=//android.widget.TextView[@text="MENUNGGU"]  timeout=10
    Element Should Be Visible  xpath=//android.widget.TextView[@text="MENUNGGU"]
    
    [Teardown]  Close Application
