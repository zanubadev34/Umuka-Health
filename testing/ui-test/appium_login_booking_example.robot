*** Settings ***
Documentation    Template UI Automation memakai Appium. Sesuaikan capability dengan emulator/perangkat masing-masing.
Library          AppiumLibrary

*** Variables ***
${REMOTE_URL}    http://localhost:4723/wd/hub
${PLATFORM}      Android
${DEVICE}        emulator-5554
${APP_PACKAGE}   host.exp.exponent
${APP_ACTIVITY}  .experience.HomeActivity

*** Test Cases ***
Login And Create Booking Flow
    [Documentation]    Contoh skenario. Locator harus disesuaikan dengan hasil inspeksi elemen aplikasi.
    Open Application    ${REMOTE_URL}    platformName=${PLATFORM}    deviceName=${DEVICE}    appPackage=${APP_PACKAGE}    appActivity=${APP_ACTIVITY}    automationName=UiAutomator2
    Wait Until Page Contains    Login    timeout=30s
    Input Text    xpath=//android.widget.EditText[1]    budi@student.ac.id
    Input Text    xpath=//android.widget.EditText[2]    password123
    Click Element    xpath=//android.widget.TextView[@text="Login"]
    Wait Until Page Contains    Dashboard    timeout=30s
    Click Element    xpath=//android.widget.TextView[@text="Lihat Layanan"]
    Wait Until Page Contains    Konsultasi Dokter Umum    timeout=30s
    Close Application
