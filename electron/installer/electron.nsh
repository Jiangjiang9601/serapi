; Serapi NSIS additions: optional Japanese dictionaries + local-update detection.
!include nsDialogs.nsh

!ifndef BUILD_UNINSTALLER
Var SerapiDictPageChecked
Var SerapiInstallDicts
Var SerapiDictCheckbox

Function SerapiDictionariesPresent
  StrCpy $0 "0"
  ${If} ${FileExists} "$INSTDIR\resources\sidecar\dictionaries\ja-ja\ja-ja.ifo"
    StrCpy $0 "1"
  ${ElseIf} ${FileExists} "$INSTDIR\resources\sidecar\dictionaries\ja-zh\ja-zh.ifo"
    StrCpy $0 "1"
  ${ElseIf} ${FileExists} "$INSTDIR\Serapi\resources\sidecar\dictionaries\ja-ja\ja-ja.ifo"
    StrCpy $0 "1"
  ${ElseIf} ${FileExists} "$INSTDIR\dictionaries\ja-ja\ja-ja.ifo"
    StrCpy $0 "1"
  ${ElseIf} ${FileExists} "$INSTDIR\Serapi\dictionaries\ja-ja\ja-ja.ifo"
    StrCpy $0 "1"
  ${EndIf}
FunctionEnd

Function SerapiDictPageCreate
  ${If} $SerapiDictPageChecked == "1"
    Abort
  ${EndIf}
  StrCpy $SerapiDictPageChecked "1"
  Call SerapiDictionariesPresent
  ${If} $0 == "1"
    StrCpy $SerapiInstallDicts "0"
    Abort
  ${EndIf}

  nsDialogs::Create 1018
  Pop $0
  ${If} $0 == error
    Abort
  ${EndIf}
  ${NSD_CreateLabel} 0 0 100% 34u "Serapi 自带可选日语词典（StarDict，约 42 MB）。$\r$\n包含日语-日语、日语-汉语、汉语-日语。词典只在本机使用，不上传服务器。"
  Pop $0
  ${NSD_CreateCheckbox} 0 48u 100% 18u "安装日语词典（可随时卸载后重装）"
  Pop $SerapiDictCheckbox
  ${NSD_SetState} $SerapiDictCheckbox ${BST_CHECKED}
  ${NSD_CreateLabel} 0 80u 100% 22u "已有本地词典时会自动跳过此页，不覆盖旧文件。"
  Pop $0
  nsDialogs::Show
FunctionEnd

Function SerapiDictPageLeave
  ${NSD_GetState} $SerapiDictCheckbox $SerapiInstallDicts
FunctionEnd

!macro customPageAfterChangeDir
  Page custom SerapiDictPageCreate SerapiDictPageLeave
!macroend
!endif

!macro customInstall
  ; Silent installs default to including dictionaries; existing files always win.
  ${If} $SerapiInstallDicts == ""
    StrCpy $SerapiInstallDicts "1"
  ${EndIf}
  ${If} ${FileExists} "$INSTDIR\resources\sidecar\dictionaries\ja-ja\ja-ja.ifo"
    StrCpy $SerapiInstallDicts "0"
  ${EndIf}
  ${If} $SerapiInstallDicts == "1"
    SetOutPath "$INSTDIR\resources\sidecar\dictionaries"
    File /r "${BUILD_RESOURCES_DIR}\dictionaries\*.*"
  ${EndIf}
!macroend
