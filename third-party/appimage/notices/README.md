# AppImage bundled-library notices

These verbatim Ubuntu package copyright files and referenced common-license
texts cover the six bundled amd64 ELF libraries listed below. The packages
were downloaded from `archive.ubuntu.com/ubuntu/pool/main` using the paths in
[`appImage-packages-x64.sh`](https://raw.githubusercontent.com/electron-userland/electron-builder-binaries/57839c6516289c0412c1b0887a6718d71e1ac5c2/appImage-packages-x64.sh).

| Package | Version | SHA-256 of downloaded `.deb` | Bundled ELF | ELF SHA-256 |
| --- | --- | --- | --- | --- |
| libgconf-2-4 | 3.2.6-0ubuntu2 | `952e3f4ed08461e2f95f38b54c66f6a84a6a393a4580e0a64ce9fe84db5b5530` | `libgconf-2.so.4` | `ba977334112bb81f6457ee4aad833c6d5f1ff731c718073cd50777d613b23185` |
| libnotify4 | 0.7.6-1ubuntu3 | `c663fc5c7d35e8ff8a08b9ad57f7c121262e22424f8b87da494ce55a9fcd8e9a` | `libnotify.so.4` | `8f42294247a886c5a94b2a0ce1c0b65e953616d7efe8da664b3826cdeae47948` |
| libappindicator1 | 12.10.1+13.10.20130920-0ubuntu4 | `2993735f38a5eecb6b2f68af99dabaa32d9c44ff16c4c9c5d8e95a07e9e78cd5` | `libappindicator.so.1` | `033b8803f20b98e8cd56fc8e75e3a71a552f75c0cff9bd0937f3ddd6ee5d2145` |
| libindicator7 | 12.10.2+14.04.20140402-0ubuntu1 | `3b8ca09d67c91f076d2880694e0e7a896e01d6d96c1f8b29526ba497dc905b31` | `libindicator.so.7` | `3b61ae3424c4800975c1806245a2d286f6e1fc49cd9350913075c27a95f3c7a0` |
| libxtst6 | 1.2.2-1 | `00410a73214c7b8a92c28731404c6e3a95d0dca08c142ec0bf6a0f9c15591aad` | `libXtst.so.6` | `38f9ccb12d2c477aad85db6279afc334d9f250f613884c188ace7232b83e9b68` |
| libxss1 | 1.2.2-1 | `759a4a9e185c76172efc48184398d377279e870a57e1ae17fe97a21067dda479` | `libXss.so.1` | `270fe6e4d430118793d01cac5c6081d0ea9e244cfcf510475bc779bef21b754a` |

Each extracted ELF was compared byte-for-byte with the corresponding file in
`~/.cache/electron-builder/appimage/appimage-12.0.1/lib/x64`. Each cached ELF
also matched the corresponding file in the LunaGlyph 1.0.29 x64 AppImage.

The package copyright entries refer to Debian common-license texts GPL-3,
LGPL-2, and LGPL-2.1. Verbatim copies are included in `common-licenses/`.

Ubuntu source descriptors for the matching package versions:

- [GConf](https://archive.ubuntu.com/ubuntu/pool/main/g/gconf/gconf_3.2.6-0ubuntu2.dsc)
- [libnotify](https://archive.ubuntu.com/ubuntu/pool/main/libn/libnotify/libnotify_0.7.6-1ubuntu3.dsc)
- [libappindicator](https://archive.ubuntu.com/ubuntu/pool/main/liba/libappindicator/libappindicator_12.10.1+13.10.20130920-0ubuntu4.dsc)
- [libindicator](https://archive.ubuntu.com/ubuntu/pool/main/libi/libindicator/libindicator_12.10.2+14.04.20140402-0ubuntu1.dsc)
- [libXtst](https://archive.ubuntu.com/ubuntu/pool/main/libx/libxtst/libxtst_1.2.2-1.dsc)
- [libXss](https://archive.ubuntu.com/ubuntu/pool/main/libx/libxss/libxss_1.2.2-1.dsc)

The descriptors identify the upstream tarballs and Ubuntu packaging changes.
Source delivery obligations are tracked separately in the project audit.
