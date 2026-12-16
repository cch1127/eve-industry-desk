; Uninstalling EVE Industry Desk wipes everything it stored on this PC:
; pilots and login tokens, settings, saved jobs, cached prices and static data, logs.
; Updates also run the old uninstaller, so nothing is deleted when ${isUpdated} is set.
!macro customUnInstall
  ${ifNot} ${isUpdated}
    RMDir /r "$PROFILE\.eve-industry-desk"
    RMDir /r "$APPDATA\EVE Industry Desk"
    RMDir /r "$APPDATA\eve-industry-desk"
    RMDir /r "$LOCALAPPDATA\eve-industry-desk-updater"
  ${endIf}
!macroend
