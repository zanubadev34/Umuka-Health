*** Settings ***
Library    RequestsLibrary

*** Variables ***
${BASE_URL}    http://localhost:4000
${EMAIL}       robot@student.ac.id
${PASSWORD}    password123

*** Test Cases ***
Register User Via API Gateway
    Create Session    gateway    ${BASE_URL}
    ${body}=    Create Dictionary    name=Robot Student    email=${EMAIL}    password=${PASSWORD}    role=student
    ${response}=    POST On Session    gateway    /api/auth/register    json=${body}    expected_status=anything
    Should Be True    ${response.status_code} == 201 or ${response.status_code} == 409

Login User Via API Gateway
    Create Session    gateway    ${BASE_URL}
    ${body}=    Create Dictionary    email=${EMAIL}    password=${PASSWORD}
    ${response}=    POST On Session    gateway    /api/auth/login    json=${body}
    Should Be Equal As Integers    ${response.status_code}    200
    Dictionary Should Contain Key    ${response.json()}    token

Get Services Via API Gateway
    Create Session    gateway    ${BASE_URL}
    ${response}=    GET On Session    gateway    /api/services
    Should Be Equal As Integers    ${response.status_code}    200
    Dictionary Should Contain Key    ${response.json()}    services
