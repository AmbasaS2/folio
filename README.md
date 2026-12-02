# 🗂️ Folio

**Folio is a lightweight, character-first doorway to your existing SillyTavern chats.**

It adds a visual character shelf to the SillyTavern welcome screen, where you can find a character first and then open, create, rename, or delete that character's chats. SillyTavern's native welcome shortcuts remain available below the shelf.


## 📸 Screenshots

<p align="center">
  <a href="assets/readme/1.6.2/en/preview.png"><img src="assets/readme/1.6.2/en/preview.png" alt="Character shelf" width="640" /></a>
</p>

<p align="center">
  <a href="assets/readme/1.6.2/en/mobile.png"><img src="assets/readme/1.6.2/en/mobile.png" alt="Mobile character shelf" width="390" /></a>
</p>

## 📥 Installation

**Current version: 1.6.2.**

1. Open **Extensions → Install extension** in SillyTavern (the option may appear under extension management).
2. Paste `https://github.com/AmbasaS2/folio` and install.
3. Reload SillyTavern, then open the welcome screen to use the Folio character shelf.

**Optional:** If native Recent Chats slows the welcome screen, reduce its two display counts to 1. Folio itself works without changing that setting.


## 🧭 How it works



**Open the welcome screen → find a character → click the portrait or name → choose an existing chat or start a new one**

The welcome shelf is built from the character list SillyTavern has already loaded. A character's chat filenames are requested only when you open that character's chat drawer or choose to resume a chat.

## 🗂️ Character shelf

<p align="center">
  <a href="assets/readme/1.6.2/en/shelf.png"><img src="assets/readme/1.6.2/en/shelf.png" alt="Character shelf in list view" width="640" /></a>
</p>

Each character card shows the portrait and name. Use the display options to show or hide tags and personal notes.



| Control or action | What it does |
|---|---|
| **Search** | Finds characters by name. Partial matches are supported. The search box shares one toolbar with tags, sorting, and the view switch. |
| **Tag** | Selects one or more SillyTavern tags. When several tags are selected, only characters that have all of them are shown. |
| **Sort menu** | Sorts by recent chat, name, chat volume, or **Random order**. Choosing Random again reshuffles. Page changes and filtering preserve the randomized order; pinned characters stay on top. |
| **Grid / List** | Switches between portrait cards and a compact list. Desktop and mobile remember their own views. |
| **Click a portrait or name** | Opens that character's chat drawer. |
| **Resume button** | Checks the saved filename and opens that exact chat directly from the shelf. If Folio can't open it, the character's chat drawer appears. |
| **Long-press or right-click a portrait** | Pins the character to the top of the shelf or removes the pin. Pinned characters stay above the selected sort order. |
| **Click the note area** | Adds or edits a short note of up to 100 characters. The note preview shows up to two lines. |
| **Page controls** | Moves between character pages when the filtered results exceed the selected page size. |

The recent-chat and chat-volume sort modes use only metadata already present in SillyTavern's loaded character records. Chat volume is based on the loaded chat-size metadata, not the number of chat rooms, and Folio does not scan individual chat files.

Portraits are loaded as they approach the visible area. If a portrait cannot be loaded, Folio shows the character's initial instead.

## 💬 Character chat drawer

Clicking a character opens a drawer containing that character's saved chat filenames. The drawer opens from the right on desktop and from the bottom on mobile. Use **×** to close it.

<p align="center">
  <a href="assets/readme/1.6.2/en/drawer.png"><img src="assets/readme/1.6.2/en/drawer.png" alt="Mobile chat drawer" width="390" /></a>
</p>

| Control or action | What it does |
|---|---|
| **Sort button** | Sorts chat titles ascending or descending, with pinned chats always at the top. |
| **Search chat titles** | Filters already-loaded chat titles for the selected character without scanning messages or making requests on each keystroke. |
| **Click a chat title** | Opens the selected chat through SillyTavern and closes the drawer. A clock icon marks the **Last opened** chat when it appears in the list. |
| **More (⋯), long-press, or right-click a chat title** | Opens pin/unpin, rename, and delete actions. Pinned chats are stored per character; pins follow renames and are removed when chats are deleted. |
| **Desktop hover or keyboard focus on a chat row** | Reveals the pencil (rename) and trash-can (delete) buttons together. Deletion requires confirmation. On touch devices, use **More (⋯)** or long-press a chat title. |
| **Start new chat** | Selects the character and starts a new chat. |
| **Page controls** | Moves between chat pages when the list exceeds the selected page size. |

Renaming requires a non-empty name and will not overwrite another chat with the same name. Deleted chats cannot be recovered, so Folio always asks for confirmation first.

## ⚙️ Extension settings

Configure Folio under **Extensions → Folio**.

<p align="center">
  <a href="assets/readme/1.6.2/en/settings.webp"><img src="assets/readme/1.6.2/en/settings.webp" alt="Folio desktop and mobile settings" width="640" /></a>
  <br /><sub>Folio 1.6 settings · test environment</sub>
</p>

| Setting | Options and behavior |
|---|---|
| **Enable Folio** | Shows or hides Folio on the welcome screen. |
| **Portrait quality** | Uses low-quality thumbnails or high-quality original portraits. |
| **Portrait ratio** | Uses 2:3 for Basic and Portrait cards and 4:5 for Minimal cards. Square sets all three styles to 1:1. |
| **Desktop / Mobile** | Each device remembers its selected style, view, and style-specific columns and display options. Recommended desktop/mobile columns are **4/2** for Basic, **5/3** for Minimal, and **3/2** for Portrait. Saved horizontal counts carry over to Basic. |
| **Vertical rows** | Choose 1–8 rows, with 4 as the default. Page size is columns × rows. The mobile profile applies up to 38rem viewport width. |
| **Display options** | Choose whether to display notes, tags, resume buttons, and a row of recent chats. The recent row is off by default. It uses loaded character metadata and lets you resume a recent chat. |
| **Chats per page** | Shows 5, 10, 15, or 20 chats per page. The default is 10. |
| **Font size** | Adjusts Folio's content text from 80% to 150%. |
| **Corners** | Switches between sharp and rounded corners. |
| **Clean up saved data** | Deletes Folio's stored settings after confirmation and returns its saved preferences to the defaults. Characters and chats are not deleted. |

For a large character library or lighter mobile use, the low-quality thumbnail option is recommended. Choose high-quality originals when portrait sharpness matters more than loading weight.

## 🌍 Interface language

Folio follows the **SillyTavern UI language** for the shelf, settings, chat drawer and dialogs. English is the fallback. Korean, Japanese, Simplified Chinese, Traditional Chinese, and Spanish translations are included. Character names, notes, and saved chat titles are never translated.

## ⚡ Lightweight behavior

Folio is designed to avoid indexing or previewing the contents of an entire chat library.

Folio does not change SillyTavern's **Recent Chats** settings or make the base welcome screen load faster by itself. If you reduce the number of chats loaded by Recent Chats, Folio provides a lightweight character-first route back to the rest of your saved chat filenames.

| Stage | Data Folio uses |
|---|---|
| **Welcome shelf** | SillyTavern's already-loaded character array and the metadata on those character records. No chat-list request is made. |
| **After opening a drawer or choosing Resume** | Folio requests chat filenames only for the selected character. |
| **Not fetched or parsed by Folio** | Chat JSONL contents, message previews, per-chat statistics, file sizes, and timestamps. |

Explicit rename/delete actions verify the affected character’s filenames before updating pins. Native chat changes synchronize only relevant pins or an already-open drawer; no polling or library-wide scan is used. A settings reset checks the saved result once and preserves the in-memory data if confirmation fails.

Opening a selected chat is handed back to SillyTavern's normal chat-opening flow. Folio itself does not generate summaries or call a language model.

## 💾 Storage and cleanup

- Profiles, horizontal counts, shared portrait rows per page, chat page size, sort modes, pinned characters, per-character pinned chats, and notes are stored in SillyTavern's extension settings. Legacy portrait-scale and fixed portrait-page-size preferences remain stored for rollback.
- Search, tag filters, and the current page are retained when returning from a chat during the same session.
- Search text, selected tag filters, and the current page are temporary view state and are not persisted.
- Folio does not make copies of chat messages or create its own chat-content database.
- **Clean up saved data** removes Folio's saved settings, sort choices, pins, and notes and restores the defaults. It does not delete character cards or chat files.

---

# 🗂️ Folio

**Folio는 기존 SillyTavern 채팅을 캐릭터부터 골라 가볍게 열 수 있는 확장입니다.**

SillyTavern 시작 화면에 캐릭터 선반을 추가해, 먼저 캐릭터를 찾고 그 캐릭터의 채팅을 열거나 새로 만들고 이름을 바꾸거나 삭제할 수 있습니다. SillyTavern의 기존 시작 화면 단축 버튼도 선반 아래에 그대로 표시됩니다.


## 📸 화면

<p align="center">
  <a href="assets/readme/1.6.2/ko/preview.png"><img src="assets/readme/1.6.2/ko/preview.png" alt="캐릭터 선반" width="640" /></a>
</p>

<p align="center">
  <a href="assets/readme/1.6.2/ko/mobile.png"><img src="assets/readme/1.6.2/ko/mobile.png" alt="모바일 캐릭터 선반" width="390" /></a>
</p>

## 📥 설치 방법

**현재 버전: 1.6.2.**

1. SillyTavern의 **확장 프로그램 → 확장 설치** 메뉴를 엽니다. 버전에 따라 확장 관리 메뉴 안에 있을 수 있습니다.
2. `https://github.com/AmbasaS2/folio`를 붙여넣고 설치합니다.
3. SillyTavern을 새로고침한 뒤 시작 화면에서 폴리오 캐릭터 선반을 사용합니다.

**선택:** 기본 Recent Chats 로딩이 느리다면 그 설정의 두 표시 개수를 1로 줄여 보세요. Folio 자체를 사용하기 위한 필수 조건은 아닙니다.


## 🧭 사용 순서



**시작 화면 열기 → 캐릭터 찾기 → 초상화나 이름 누르기 → 기존 채팅을 열거나 새 대화 시작하기**

시작 화면의 캐릭터 선반은 SillyTavern이 이미 불러온 캐릭터 목록으로 만듭니다. 캐릭터의 채팅 파일명은 해당 캐릭터의 채팅 서랍을 직접 열거나 이어하기를 선택했을 때만 요청합니다.

## 🗂️ 캐릭터 선반

<p align="center">
  <a href="assets/readme/1.6.2/ko/shelf.png"><img src="assets/readme/1.6.2/ko/shelf.png" alt="목록 보기로 전환한 캐릭터 선반" width="640" /></a>
</p>

각 캐릭터 카드에는 초상화와 이름이 표시됩니다. 표시 옵션에서 태그와 개인 메모를 켜거나 끌 수 있습니다.



| 조작 | 기능 |
|---|---|
| **검색** | 캐릭터 이름으로 찾습니다. 이름 일부만 입력해도 검색됩니다. 검색창과 태그, 정렬, 보기 전환 버튼은 한 줄에 모여 있습니다. |
| **태그** | SillyTavern 태그를 하나 이상 선택합니다. 여러 태그를 고르면 선택한 태그를 모두 가진 캐릭터만 표시됩니다. |
| **정렬 메뉴** | 최근 대화순, 이름 오름차순·내림차순, 대화량 많은 순, **랜덤 정렬**을 지원합니다. 랜덤을 다시 선택하면 새로 섞고, 페이지를 넘기거나 필터를 바꿀 때는 순서가 유지됩니다. 고정한 캐릭터는 위에 남습니다. |
| **그리드 / 목록** | 초상화 카드와 간결한 목록을 오갑니다. PC와 모바일에서 선택한 보기를 각각 기억합니다. |
| **이어하기 버튼** | 해당 캐릭터의 마지막 채팅 파일명을 확인하고, 일치하는 채팅을 선반에서 바로 엽니다. 해당 채팅을 열 수 없으면 그 캐릭터의 채팅 서랍이 열립니다. |
| **초상화 또는 이름 클릭** | 해당 캐릭터의 채팅 서랍을 엽니다. |
| **초상화 길게 누르기 또는 우클릭** | 캐릭터를 선반 상단에 고정하거나 고정을 해제합니다. 고정한 캐릭터는 선택한 정렬 순서보다 위에 유지됩니다. |
| **메모 영역 클릭** | 최대 100자의 짧은 메모를 추가하거나 수정합니다. 메모는 카드에서 최대 2줄까지 표시됩니다. |
| **페이지 버튼** | 필터링한 결과가 설정한 페이지당 개수를 넘으면 캐릭터 페이지를 이동합니다. |

최근 대화순과 대화량 많은 순은 SillyTavern이 이미 불러온 캐릭터 정보 안의 메타데이터만 사용합니다. 대화량은 채팅방 개수가 아니라 이미 불러온 채팅 크기 정보를 기준으로 하며, 개별 채팅 파일을 훑어보지 않습니다.

초상화는 화면에 가까워질 때 불러옵니다. 초상화를 불러오지 못하면 캐릭터 이름의 첫 글자를 대신 표시합니다.

## 💬 캐릭터 채팅 서랍

캐릭터를 누르면 그 캐릭터에게 저장된 채팅 파일명이 서랍에 표시됩니다. PC에서는 오른쪽에서, 모바일에서는 아래쪽에서 서랍이 열립니다. **×**를 눌러 서랍을 닫을 수 있습니다.

<p align="center">
  <a href="assets/readme/1.6.2/ko/drawer.png"><img src="assets/readme/1.6.2/ko/drawer.png" alt="모바일 채팅 서랍" width="390" /></a>
</p>

| 조작 | 기능 |
|---|---|
| **정렬 버튼** | 채팅 제목을 오름차순 또는 내림차순으로 정렬하고, 고정한 채팅방은 맨 위에 표시합니다. |
| **채팅방 이름 검색** | 선택한 캐릭터의 이미 불러온 채팅방 이름을 검색합니다. 입력할 때 새 파일을 열거나 추가 요청을 보내지 않습니다. |
| **채팅 제목 클릭** | 선택한 채팅을 SillyTavern에서 열고 서랍을 닫습니다. 목록에 **마지막 대화**가 있으면 시계 아이콘이 표시됩니다. |
| **더보기(⋯), 채팅 제목 길게 누르기 또는 우클릭** | **상단 고정·고정 해제**, 이름 바꾸기, 삭제 메뉴를 엽니다. 고정은 캐릭터별로 저장하고 이름을 바꾸면 따라가며, 채팅방을 삭제하면 고정도 정리합니다. |
| **데스크톱에서 채팅에 마우스를 올리거나 키보드 포커스 이동** | 연필(이름 변경)과 휴지통(삭제) 버튼이 함께 나타납니다. 삭제는 확인 후 진행합니다. 터치 기기에서는 **더보기(⋯)**를 누르거나 채팅 제목을 길게 누릅니다. |
| **새 대화 시작** | 캐릭터를 선택하고 새 채팅을 시작합니다. |
| **페이지 버튼** | 채팅 목록이 설정한 페이지당 개수를 넘으면 채팅 페이지를 이동합니다. |

채팅 이름은 한 글자 이상 입력해야 하며, 같은 캐릭터에게 이미 있는 채팅과 같은 이름으로 덮어쓸 수 없습니다. 삭제한 채팅은 복구할 수 없으므로 Folio가 먼저 확인합니다.

## ⚙️ 확장 설정

**확장 프로그램 → Folio**에서 설정합니다.

<p align="center">
  <a href="assets/readme/1.6.2/ko/settings.webp"><img src="assets/readme/1.6.2/ko/settings.webp" alt="Folio PC 및 모바일 설정" width="640" /></a>
  <br /><sub>Folio 1.6 설정 화면 · 테스트 환경</sub>
</p>

| 설정 | 선택 항목과 기능 |
|---|---|
| **Folio 활성화** | 시작 화면에서 Folio를 표시하거나 숨깁니다. |
| **초상화 화질** | 저화질 썸네일 또는 고화질 원본 초상화를 사용합니다. |
| **초상화 비율** | 기본형·초상화형은 2:3, 미니멀형은 4:5로 표시합니다. 정사각형을 고르면 세 스타일 모두 1:1로 표시합니다. |
| **PC / 모바일** | 기기별로 선택한 스타일과 보기, 스타일별 열 개수와 표시 옵션을 기억합니다. 추천 열 개수는 PC/모바일에서 기본 **4/2**, 미니멀 **5/3**, 초상화 **3/2**입니다. 기존 가로 개수는 기본 스타일에서 이어받습니다. |
| **세로 줄 수** | 1~8줄 중 선택하며 기본값은 4입니다. 한 페이지에 표시하는 개수는 가로 개수 × 세로 줄 수입니다. 화면 폭 38rem 이하에서는 모바일 설정을 사용합니다. |
| **표시 옵션** | 메모, 태그, 이어하기 버튼, 최근 대화 영역을 표시할지 선택합니다. 최근 대화는 기본으로 숨겨집니다. 켜면 이미 불러온 캐릭터 정보를 사용해 최근 대화를 이어갈 수 있습니다. |
| **페이지당 채팅 개수** | 한 페이지에 5, 10, 15, 20개 중 하나를 표시합니다. 기본값은 10개입니다. |
| **글씨 크기** | Folio 내용의 글씨 크기를 80%에서 150%까지 조절합니다. |
| **모서리** | 각진 모서리와 둥근 모서리를 전환합니다. |
| **세팅 데이터 정리** | 확인 후 Folio에 저장된 설정을 삭제하고 저장된 환경설정을 기본값으로 되돌립니다. 캐릭터와 채팅은 삭제하지 않습니다. |

캐릭터가 많거나 모바일에서 가볍게 사용하고 싶다면 저화질 썸네일을 권장합니다. 불러오기 부담보다 초상화의 선명도가 더 중요할 때는 고화질 원본을 선택하면 됩니다.

## 🌍 화면 언어

폴리오는 **SillyTavern의 UI 언어 설정**을 자동으로 따릅니다. 캐릭터 목록, 확장 설정, 정렬, 채팅방 목록과 확인창에 적용됩니다. 영어를 기본으로 한국어·일본어·중국어 간체·중국어 번체·스페인어를 지원하며, 그 외 언어는 영어로 표시합니다. 기존 캐릭터 이름·메모·채팅방 제목은 번역하거나 변경하지 않습니다.

## ⚡ 가벼운 동작 구조

Folio는 전체 채팅 라이브러리의 내용을 색인하거나 미리보기로 만들지 않도록 설계되어 있습니다.

Folio 자체가 SillyTavern의 **Recent Chats** 설정을 바꾸거나 기본 시작 화면의 로딩을 직접 빠르게 만드는 것은 아닙니다. Recent Chats가 불러오는 채팅 수를 줄여 두었다면, Folio가 나머지 저장된 채팅 파일명으로 다시 들어갈 수 있는 가벼운 캐릭터 중심 경로를 제공합니다.

| 단계 | Folio가 사용하는 정보 |
|---|---|
| **시작 화면의 캐릭터 선반** | SillyTavern이 이미 불러온 캐릭터 배열과 캐릭터 정보 안의 메타데이터만 사용합니다. 채팅 목록을 요청하지 않습니다. |
| **채팅 서랍을 열거나 이어하기를 선택한 뒤** | 선택한 캐릭터의 채팅 파일명만 요청합니다. |
| **Folio가 가져오거나 분석하지 않는 정보** | 채팅 JSONL 내용, 메시지 미리보기, 채팅별 통계, 파일 크기와 시각 정보입니다. |

이름 변경·삭제 작업에서는 해당 캐릭터의 파일명을 확인한 뒤 고정 정보를 갱신합니다. 기본 채팅 관리 기능의 변경은 관련 고정 정보 또는 이미 열린 서랍에만 반영하며, 주기적 조회나 전체 채팅 목록 검색은 하지 않습니다. 세팅 데이터 정리는 저장 결과를 한 번 확인하고 확인 실패 시 메모리의 기존 데이터를 보존합니다.

선택한 채팅을 실제로 여는 일은 SillyTavern의 기본 채팅 열기 흐름에 넘깁니다. Folio 자체는 요약을 만들거나 언어 모델을 호출하지 않습니다.

## 💾 저장과 데이터 정리

- 화면 설정, 공통 세로 줄 수, 페이지당 채팅 개수, 캐릭터·채팅 정렬, 고정한 캐릭터와 채팅방, 메모는 SillyTavern의 확장 설정에 저장됩니다. 예전 초상화 크기와 고정 페이지당 초상화 개수 설정값은 롤백을 위해 보존합니다.
- 같은 세션에서 채팅을 마치고 선반으로 돌아오면 검색, 태그 필터, 페이지가 유지됩니다.
- 검색어, 선택한 태그 필터와 현재 페이지는 임시 화면 상태이며 저장되지 않습니다.
- Folio는 채팅 메시지의 사본을 만들거나 별도의 채팅 내용 데이터베이스를 만들지 않습니다.
- **세팅 데이터 정리**는 Folio에 저장된 설정, 정렬 선택, 고정과 메모를 삭제하고 기본값으로 되돌립니다. 캐릭터 카드나 채팅 파일은 삭제하지 않습니다.

---

## Copyright & License

Copyright © 2026 AmbasaS2  
Licensed under the GNU Affero General Public License v3.0.  
https://github.com/AmbasaS2

The full license text is provided in the `LICENSE` file.
