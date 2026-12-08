[English](#english) | [한국어](#korean)

<a name="english"></a>

# 🗂️ Folio

## ⬇️ Install Folio

[Download on GitHub](https://github.com/AmbasaS2/folio)

```txt
https://github.com/AmbasaS2/folio
```

## Who is this extension for? ✍️(◔◡◔)

- 🗂️ Anyone who wants to give the SillyTavern welcome screen a platform-like look centered on character portraits
- 🔎 Anyone who wants to find characters and existing chats easily with search, tags, and sorting
- 📌 Anyone who wants to pin frequently used characters and manage notes and chats in one place

> **Let's turn the welcome screen into a platform!**
>
> Folio is an extension that transforms the SillyTavern welcome screen into a platform-like interface centered on character portraits.

## ⚡ Quick start

> **Welcome screen → Find a character in Folio → Click their portrait or name → Open an existing chat or start a new one**
>
> Reducing both Recent Chats display counts to 1 is optional. Only do this if you want to reduce the loading burden on the welcome screen.

<p align="center">
  <a href="assets/readme/notion-mobile/en/01-character-shelf.png"><img src="assets/readme/notion-mobile/en/01-character-shelf.png" alt="Mobile two-column example You can set how many characters appear per row separately for desktop and mobile! I've set mine to three per row on mobile." width="400" /></a><br />
  Mobile two-column example<br />You can set how many characters appear per row separately for desktop and mobile!<br />I've set mine to three per row on mobile.
</p>

---

## What is Folio?

**Folio** was made for two reasons:

1. To keep SillyTavern convenient to use even after adjusting the settings to address slow welcome screen loading caused by recent chats
2. To give the welcome screen a platform-like interface

> **Important: Folio itself does not have a feature that speeds up SillyTavern loading.**
>
> First, configure Recent Chats so it doesn't read a large number of chats. Folio then restores convenient access to the chats that no longer appear on the welcome screen.
>
> If loading is slow for other reasons... you'll need to fix those some other way.

---

## Optional: If the welcome screen loads slowly, lighten Recent Chats

If heavy chats are slowing down the welcome screen, the following steps can help.

1. On the welcome screen, click the **gear on the right side of Recent Chats**.
2. Set **both numbers in Recent Chats Settings to 1**.
3. Save!

<p align="center">
  <a href="assets/readme/notion-mobile/en/02-recent-chats.png"><img src="assets/readme/notion-mobile/en/02-recent-chats.png" alt="You can use Folio without changing these settings. This guide is for reducing slow loading caused by heavy chats." width="400" /></a><br />
  You can use Folio without changing these settings.<br />This guide is for reducing slow loading caused by heavy chats.
</p>

This reduces chat loading on the welcome screen because only the most recent chat is loaded.<br />
(If that chat is heavy, it may still be slow...) However, Recent Chats will now show only that one chat, and the rest will no longer be visible.<br />
You can no longer open those other recent chats directly from the welcome screen.

That's where Folio comes in.<br />
Click the character you want in Folio to see the names of that character's saved chats again.

---

## 📖 User guide

### 1. The welcome screen changes automatically after installation

Once you install and enable the extension, character portraits appear on the welcome screen when no chat is selected.

- Search for characters by name.
- View the tags you've already assigned in SillyTavern on each card.<br />If tags are hidden, enable them in the extension settings.
- Browse characters by switching pages.
- Click the **sort** button next to Search to change the character sort order.
- Use the buttons beside it to switch between **Grid** and **List** views.

<p align="center">
  <a href="assets/readme/notion-mobile/en/03-list-view.png"><img src="assets/readme/notion-mobile/en/03-list-view.png" alt="List view" width="400" /></a><br />
  List view
</p>

<p align="center">
  <a href="assets/readme/notion-mobile/en/04-character-sort.png"><img src="assets/readme/notion-mobile/en/04-character-sort.png" alt="Character sort menu" width="400" /></a><br />
  Character sort menu
</p>

---

### 2. Find characters with search, tags, and sorting

#### 🔎 Search

Search by character name.<br />
Your search text is retained when you leave a chat and return to the welcome screen.<br />
You'll need to search again when you reopen SillyTavern.

#### 🏷️ Tags

Select multiple existing SillyTavern tags.<br />
If you select several tags, **only characters with all the selected tags** are displayed.<br />
Click **All** at the top to clear the selection and return to all characters.

#### ↕️ Character sorting

Recently chatted / Name (A–Z) / Name (Z–A) / Most chat data / Random order are supported.<br />
Selecting Random order again reshuffles the characters, while switching pages or changing filters preserves the order.

Chat volume is based on the chat size information SillyTavern has already included in its character list, not the number of chat rooms.

---

### 3. Click a portrait to open the chat drawer

Clicking a character's portrait or name opens a drawer at the bottom of the chat area on both desktop and mobile.<br />
On desktop, it matches the width of the chat area.

- Click a chat title to enter that chat.<br />The last opened chat has a subtle theme-colored background and a small **clock icon** at the right end of its title.
- Click the **→ Resume** button on the right side of the character information area to go directly to the confirmed last chat.<br />If the last chat is missing, only the remaining chats are shown.<br />Close the drawer with the **×** at the top right.
- **Search chat titles** searches only the saved chat titles of the selected character.<br />It does not read chat contents.
- Click the **sort** button at the top of the drawer to sort titles in ascending or descending order.<br />Pinned chats appear at the top.
- Change the number of chats per page in the extension settings.
- Switch pages at the bottom left of the list, or use **Start new chat** at the bottom right to create a new chat.<br />If there are many chats, only the list scrolls and the buttons stay at the bottom of the drawer.

<p align="center">
  <a href="assets/readme/notion-mobile/en/05-chat-drawer.png"><img src="assets/readme/notion-mobile/en/05-chat-drawer.png" alt="Example chat drawer. A clock appears to the right of the last opened chat's title." width="400" /></a><br />
  Example chat drawer.<br />A clock appears to the right of the last opened chat's title.
</p>

#### 🖱️ Rename and delete on desktop

**Right-click** a chat title to open a small action menu.<br />
From there, you can pin or unpin a chat, rename it, or delete it.

To rename or delete a chat quickly, hover over its title or move keyboard focus to it and click the pencil or trash-can button that appears on the right.

#### 📱 Rename and delete on mobile

**Long-press** a chat title or tap the **⋯** button on the right to open a small action menu.<br />
From there, you can pin or unpin a chat, rename it, or delete it.

<p align="center">
  <a href="assets/readme/notion-mobile/en/06-chat-sort.png"><img src="assets/readme/notion-mobile/en/06-chat-sort.png" alt="Sorting the chat list" width="400" /></a><br />
  Sorting the chat list
</p>

<p align="center">
  <a href="assets/readme/notion-mobile/en/07-chat-actions.png"><img src="assets/readme/notion-mobile/en/07-chat-actions.png" alt="Pinning, renaming, and deleting chats" width="400" /></a><br />
  Pinning, renaming, and deleting chats
</p>

---

### 4. Leave notes and pin frequently used characters

#### ✍️ Notes

The information area blends the theme UI background with 20% of the theme border color and joins the rounded portrait in grid view.<br />
The note area uses a distinct, stronger theme tint; the Folio heading sits separately from the grouped search, tags, sort and view controls.<br />
Tag backgrounds blend that information surface with the theme underline color, and tag text uses a softened theme body color.<br />
Click the note area to leave a short note of up to 100 characters.<br />
Line breaks entered in notes are saved.<br />
Basic and Portrait cards show up to two lines, while Minimal cards and List view show one line.

Great for noting a character's version or AU, or leaving a quick note to tell characters apart.

#### 📌 Pinning

Right-click a portrait on desktop or long-press it on mobile to pin the character to the top or unpin them.

Pinned characters appear first among the characters that match the search and tag filters.<br />
Only pinned characters have a small pin outside the portrait.

<p align="center">
  <a href="assets/readme/notion-mobile/en/08-portrait-and-memo.png"><img src="assets/readme/notion-mobile/en/08-portrait-and-memo.png" alt="Portrait style with pin indicators and theme-colored information areas" width="400" /></a><br />
  Portrait style with pin indicators and theme-colored information areas
</p>

---

### 5. Adjust the display in the extension settings

Folio automatically follows the SillyTavern UI language.

The extension settings have three sections:

- **Shared settings:** Enable Folio and clean up saved data. Click the info icon beside cleanup to check what it removes.
- **Desktop / Mobile:** Expand either section to customize that device. The current device starts expanded, with font size at the top.
- All display preferences are remembered separately for each device. Previous shared values remain in use until you change them.

#### 🖼️ Portraits

- Quality: Low-resolution thumbnail / High-resolution original (default: High-resolution original)
- Ratio: Portrait / Square (default: Portrait).<br />Portraits are displayed at 2:3 in Basic and Portrait styles, and at 4:5 in Minimal style.<br />Square uses a 1:1 ratio.

#### 🗂️ Desktop and mobile layout

- Choose a **card style**: Basic / Minimal / Portrait.<br />Basic shows information below the portrait, while Minimal arranges the portrait and information more compactly.<br />In Grid view, Portrait style places a name badge in the bottom right of the image.
- Choose 2 to 7 items across on desktop and 1 to 5 on mobile.<br />Recommended desktop/mobile counts: Basic 4/2, Minimal 5/3, Portrait 3/2.<br />Your previously saved horizontal counts carry over to Basic style.
- Vertical rows: 1 to 8 (default: 4)
- The number of characters shown per page is calculated automatically by multiplying the horizontal count by the number of vertical rows.
- The visibility of notes, tags, the Resume button, and recently chatted characters, as well as the horizontal count, is remembered separately for each device and style.<br />**Show recently chatted characters** is off by default.
- The selected Grid or List view on the welcome screen is remembered separately for desktop and mobile. Folio selects device profiles from browser device information, not window width; narrow-screen controls still adapt to the viewport.
- Chats per page: choose 5 / 10 / 15 / 20 in each device's dropdown (default: 5).

#### 📄 Font size and corners

- Font size: 60% to 150% in 10% steps, independently for PC and mobile (default: 100%; existing shared values are retained as each device's fallback).
- Corners: Sharp / Rounded (default: Rounded)
- Font size applies to card information, notes, recent character shortcuts, shelf search text, the chat drawer, and menus.<br />The Folio title and extension settings themselves do not get larger.

<p align="center">
  <a href="assets/readme/notion-mobile/en/09-device-settings-v1622.svg"><img src="assets/readme/notion-mobile/en/09-device-settings-v1622.svg" alt="Mobile device settings expanded (illustration)" width="400" /></a><br />
  Mobile device settings expanded (illustration)
</p>

<p align="center">
  <a href="assets/readme/notion-mobile/en/10-common-settings-v1622.svg"><img src="assets/readme/notion-mobile/en/10-common-settings-v1622.svg" alt="Shared settings with cleanup help expanded (illustration)" width="400" /></a><br />
  Shared settings with cleanup help expanded (illustration)
</p>

#### To completely clear Folio's saved data

Even if you uninstall or reinstall Folio, Folio's data saved in SillyTavern's extension settings may remain.<br />
Follow these steps to reset it completely.

1. Expand **Extension management → Folio**.
2. In Shared settings, click **Clean up saved data**. The information icon beside the button explains what is cleared and what is retained.
3. Review what will be cleared in the confirmation dialog, then proceed.

> **What gets cleared:** Portrait quality and ratio, card style, view, horizontal count and display options for each device, device-specific vertical row count, chats per page, font size, corners, character and chat sorting, pinned items, and notes
>
> **What stays:** Your existing SillyTavern data, including characters, chats, tags, and portraits

---

## How can Folio overhaul the welcome screen and still keep loading lightweight?

Folio builds its initial screen using only the character list, tag information, and lightweight sorting metadata that SillyTavern has already loaded when opening the welcome screen.

### 🏠 Welcome screen

The initial screen does not call the chat list API or read JSONL contents.<br />
Only the character cards for the current page are created, and portraits are loaded lazily as they approach the visible area.<br />
Cards on the next page are not created until you switch pages.

### 🚪 When you click a character

When opening the drawer or using Resume, Folio requests only that character's list of chat filenames, once.<br />
Closing and reopening the drawer makes one new request to check for an updated list.<br />
Sorting titles and changing pages use the existing list, so no additional request is needed.<br />
After a successful rename or deletion, Folio checks that same lightweight filename list once more to reflect the result.

### 💾 What Folio saves

Notes, pinned items, character and chat sorting preferences, and extension settings (device-specific styles and views, quality, pagination, font size, corners, etc.) are saved in SillyTavern's extension settings.<br />
Nothing is saved just to display the initial defaults.

### 🪶 What Folio does not save

Search text, selected tags, current page number, chat filename lists, image copies, and chat JSONL contents are not saved.<br />
When you leave a chat and return to the welcome screen in the same session, your search, tags, sort order, and page are retained.

> Folio does not read chat contents, the last message, message counts, file sizes, or modification times just to display the chat list.<br />
> The recently chatted characters area also uses character information SillyTavern has already loaded.<br />
> When you click a chat title or Resume to actually enter a chat, of course SillyTavern opens the selected chat JSONL.

---

## Read before installing!

> **The first time you run the extension, there is no image cache, so images may take some time to load.**
>
> They may appear faster afterward thanks to the browser's normal image cache.
>
> I set the default to original images to avoid pixelated portraits.<br />
> As a result, the loading cost is not exactly the same as running without Folio.<br />
> But it's nowhere near the bottleneck of reading multiple chat JSONL files.<br />
> The card UI is created first, and images are loaded as they approach the visible area.

> If your device is low-powered and you'd like lighter image loading,<br />choose **Extension management → Folio → Desktop or Mobile → Portrait quality → Low-resolution thumbnail**!<br />They look decent enough on mobile.
>
> Reducing the desktop or mobile horizontal count and the device-specific vertical row count to show fewer characters per page also helps.

> Notes, pinned items, and settings add a really, really tiny amount of data to SillyTavern's settings file.<br />Folio does not accumulate chat lists or image copies.

---

## Features that will not be implemented in the future

1. **Sorting characters by the number of chat rooms**

   This would require checking the chat list of every character individually, so I left it out.<br />(Sorting by chat volume using information already in memory is supported.)

2. **Sorting chat rooms by actual recent chat activity**

   The lightweight filename list does not include modification times.<br />Reading more chat information to get dates would defeat the purpose of Folio, so only ascending/descending title sorting is supported.

3. **Showing character information and greetings first when clicking a character**

   This adds another step before entering a chat.<br />Doing it properly would mean adding translation or bringing over almost all the features of the character tab, which goes against the purpose of Folio: making the welcome screen intuitive and lightweight.<br />~~Edit characters in the character tab!~~

4. **Searching chats across all characters at once**

   Folio already supports **searching chat titles for the selected character**.<br />However, it does not collect all characters' chats onto one screen for a combined search.<br />If you prefer chat-first management, I recommend the ChatList extension.<br />Both extensions change the welcome screen, so using them together may cause conflicts.

   If you'd rather see chats instead of characters arranged intuitively on the welcome screen, I recommend ChatList!

5. **A separate Folio theme**

   Apart from corner styling, Folio follows SillyTavern's theme fonts and color variables.<br />I won't add separate theme features that could slow down loading.<br />(A little more CSS won't necessarily make things slower, but this is a choice to minimize potential conflicts in the first place.)

**Folio builds its initial screen with information SillyTavern has already loaded when opening the welcome screen whenever possible, so I have no plans to add features that require reading chats in advance.**

---

## Anticipated Q&A

<details>
<summary>1. SillyTavern got slower after installing Folio. What should I do?</summary>

Liar!<br />
Just kidding. Disable Folio, reopen SillyTavern, and check whether it is noticeably faster.

If it really is faster, your device may be struggling with image rendering.<br />
Lower the portrait quality to low-resolution thumbnails and reduce the horizontal count or number of vertical rows.

It might also slow down when searching or selecting tags.<br />
This won't normally happen, but if you've downloaded something close to thousands... of characters, searching through memory can take a moment.

In short:<br />
Possibility 1) It may already be slow without Folio...<br />
Possibility 2) Your server may be struggling to handle original portrait rendering...<br />
Possibility 3) You may have so many characters (thousands) that things briefly stutter **while searching**...

</details>

<details>
<summary>2. The layout breaks with a certain theme. What should I do?</summary>

I've confirmed it works with the default SillyTavern theme.<br />
However, if you have several layers of CSS on the welcome screen or use another extension that significantly changes it, naturally the layout can break.

Every possible custom combination is... beyond my power...

</details>

<details>
<summary>3. Can I change the colors or design with CSS?</summary>

I made Folio inherit the existing theme to keep it as lightweight and compatible as possible. You're welcome to customize it to your taste.<br />
In fact, I already use CSS that hides everything on the welcome screen except Folio.<br />
If you come up with something good, share it with me too.

</details>

<details>
<summary>4. I want to show only Folio without Recent Chats, like in the example images.</summary>

```css
/* Hide the entire native Recent Chats panel on the welcome screen */
#chat > .welcomePanel {
    display: none !important;
}
```

Make sure to configure the gear settings before hiding it!

</details>

---

### Debug logs

Click the **Debug logs** button at the bottom of extension settings if something goes wrong.

It opens in a separate SillyTavern popup without expanding the settings panel.

Filter by level or refresh the list. Copy logs copies all records, even when a filter is active.

Up to 200 records are kept in memory and cleared on page reload. Chat text, prompts and API keys are not logged.

<a name="korean"></a>

# 🗂️ Folio 폴리오

## ⬇️ Folio 폴리오 설치하기

[GitHub 다운로드](https://github.com/AmbasaS2/folio)

```txt
https://github.com/AmbasaS2/folio
```

## 이 확장, 누가 쓰면 좋을까? ✍️(◔◡◔)

- 🗂️ 실리태번 메인을 캐릭터 초상화 중심의 플랫폼처럼 꾸미고 싶은 사람
- 🔎 캐릭터와 기존 채팅을 검색, 태그, 정렬로 편하게 찾고 싶은 사람
- 📌 자주 쓰는 캐릭터를 고정하고 메모나 채팅을 한곳에서 관리하고 싶은 사람

> <b>메인을 플랫폼처럼 만들어버리자!</b>
>
> Folio는 실리태번 메인 화면을 캐릭터 초상화 중심의 플랫폼처럼 바꾸는 확장 프로그램입니다.

## ⚡ 간단 사용 설명

> <b>메인 화면 → Folio에서 캐릭터 찾기 → 초상화나 이름 클릭 → 기존 채팅 열기 또는 새 대화 시작</b>
>
> Recent Chats 표시 개수를 각각 1로 줄이는 것은 메인 로딩 부담을 낮추고 싶을 때만 하는 선택 설정입니다.

<p align="center">
  <a href="assets/readme/notion-mobile/01-character-shelf.png"><img src="assets/readme/notion-mobile/01-character-shelf.png" alt="모바일 2열 사용 예시 PC와 모바일에서 한 줄에 몇 명을 보여 줄지는 따로 조절 가능! 저는 모바일도 한 줄에 3명으로 해뒀습니다." width="400" /></a><br />
  모바일 2열 사용 예시<br />PC와 모바일에서 한 줄에 몇 명을 보여 줄지는 따로 조절 가능! <br />저는 모바일도 한 줄에 3명으로 해뒀습니다.
</p>

---

## Folio가 뭔가요?

<b>Folio</b>는

1. 최근 채팅을 불러오느라 실리태번 메인 화면 로딩이 길어지는 문제를 해결한 세팅 상태에서도 실리를 불편함 없이 사용하기 위해
2. 메인을 플랫폼처럼 보이게 UI를 구현하기 위해 제작한 확장 프로그램입니다.

> <b>중요: Folio 자체에 실리태번 로딩을 빠르게 만드는 기능이 있는 것은 아닙니다.</b>
>
> Recent Chats가 많은 채팅을 읽지 않도록 먼저 설정하고, 그 결과 메인에서 사라지는 채팅 접근성을 Folio가 대신 채우는 구조입니다.
>
> 다른 이유로 로딩이 느린 것은... 다른 방법으로 해결해야 합니다.

---

## 선택: 메인 로딩이 느리다면 Recent Chats를 가볍게 설정합니다

채팅이 무거워서 메인 화면 로딩이 지연되는 문제는 아래 과정으로 줄일 수 있습니다.

1. 메인 화면에서 <b>Recent Chats 칸 오른쪽의 톱니바퀴</b>를 누릅니다.
2. <b>Recent Chats Settings의 두 가지 숫자를 모두 1</b>로 바꿉니다.
3. 저장!

<p align="center">
  <a href="assets/readme/notion-mobile/02-recent-chats.png"><img src="assets/readme/notion-mobile/02-recent-chats.png" alt="이렇게 세팅 안 하셔도 폴리오는 사용 가능합니다. 채팅이 무거워져서 로딩이 오래 걸리는 현상을 줄이기 위한 안내입니다." width="400" /></a><br />
  이렇게 세팅 안 하셔도 폴리오는 사용 가능합니다.<br />채팅이 무거워져서 로딩이 오래 걸리는 현상을 줄이기 위한 안내입니다.
</p>

이렇게 하면 가장 최근의 채팅만 불러오기 때문에 메인 화면의 채팅 로딩 부담이 줄어듭니다.<br />(최근 채팅이 무거우면 어쩔 수 없이 느리겠지만...) 다만 Recent Chats에는 가장 최근 채팅 하나만 남고 나머지 채팅은 보이지 않게 됩니다.<br />나머지 최근 채팅을 메인에서 바로 열 수 없게 되는 것입니다.

이 문제는 이제 Folio가 해결합니다.<br />Folio에서 원하는 캐릭터를 누르면 그 캐릭터의 저장된 채팅방 이름을 다시 볼 수 있습니다.

---

## 📖 사용 설명서

### 1. 설치하면 메인 화면이 자동으로 바뀝니다

확장 프로그램을 설치하고 활성화하면, 채팅이 선택되지 않은 메인 화면에 캐릭터 초상화가 나열됩니다.

- 캐릭터 이름으로 검색할 수 있습니다.
- 실리태번에 이미 붙여 둔 태그를 카드에서 확인할 수 있습니다.<br />태그 표시가 꺼져 있으면 확장 관리에서 켤 수 있습니다.
- 페이지를 넘기며 캐릭터를 찾아볼 수 있습니다.
- 검색창 옆의 <b>정렬</b> 버튼을 누르면 캐릭터 정렬 순서를 바꿀 수 있습니다.
- 그 옆의 버튼으로 <b>그리드</b>와 <b>목록</b> 보기를 바꿀 수 있습니다.

<p align="center">
  <a href="assets/readme/notion-mobile/03-list-view.png"><img src="assets/readme/notion-mobile/03-list-view.png" alt="목록 보기로 바꾼 모습" width="400" /></a><br />
  목록 보기로 바꾼 모습
</p>

<p align="center">
  <a href="assets/readme/notion-mobile/04-character-sort.png"><img src="assets/readme/notion-mobile/04-character-sort.png" alt="캐릭터 정렬 메뉴" width="400" /></a><br />
  캐릭터 정렬 메뉴
</p>

---

### 2. 캐릭터를 검색/태그/정렬로 찾습니다

#### 🔎 검색

캐릭터 이름을 기준으로 검색합니다.<br />채팅에서 메인으로 돌아오면 검색어가 유지됩니다.<br />실리태번을 다시 열면 새로 검색해야 합니다.
#### 🏷️ 태그

실리태번의 기존 태그를 여러 개 고를 수 있습니다.<br />여러 태그를 선택하면 <b>선택한 태그를 모두 가진 캐릭터만</b> 표시됩니다.<br />맨 위의 <b>전체</b>를 누르면 선택을 모두 해제하고 전체 캐릭터로 돌아갑니다.
#### ↕️ 캐릭터 정렬

최근 대화순 / 이름 오름차순 / 이름 내림차순 / 대화량 많은 순 / 랜덤 정렬을 지원합니다.<br />랜덤을 다시 고르면 새로 섞고, 페이지를 넘기거나 필터를 바꿔도 순서를 유지합니다.

대화량은 실리태번이 캐릭터 목록에 이미 넣어 둔 chat size 기준이며, 채팅방 개수와는 다릅니다.

---

### 3. 초상화를 누르면 채팅 서랍이 열립니다

캐릭터 초상화나 이름을 누르면 PC와 모바일 모두 채팅 영역 하단에 서랍이 열립니다.<br />PC에서는 채팅 영역 너비에 맞춰 표시됩니다.

- 채팅방 이름을 누르면 해당 채팅으로 들어갑니다.<br />마지막으로 열었던 방에는 옅은 테마색 배경과 제목 오른쪽 끝의 작은 <b>시계 아이콘</b>이 표시됩니다.
- 캐릭터 정보 영역 오른쪽의 <b>→ 이어하기</b>를 누르면 확인된 마지막 대화로 바로 들어갑니다.<br />마지막 대화가 사라졌다면 남아 있는 채팅방만 보여 줍니다.<br />서랍은 오른쪽 위의 <b>×</b>로 닫을 수 있습니다.
- <b>채팅방 이름 검색</b>으로 선택한 캐릭터의 저장된 채팅 제목만 검색할 수 있습니다.<br />채팅 본문을 읽지는 않습니다.
- 서랍 상단의 <b>정렬</b> 버튼을 눌러 채팅 제목을 오름차순/내림차순으로 정렬할 수 있습니다.<br />고정한 방은 맨 위에 표시합니다.
- 페이지당 채팅 개수는 확장 설정에서 바꿀 수 있습니다.
- 목록 아래 왼쪽에서 페이지를 이동하고, 오른쪽의 <b>새 대화 시작</b>으로 새 채팅을 만들 수 있습니다.<br />채팅이 많으면 목록만 스크롤되고, 버튼은 서랍 아래에 남아 있습니다.

<p align="center">
  <a href="assets/readme/notion-mobile/05-chat-drawer.png"><img src="assets/readme/notion-mobile/05-chat-drawer.png" alt="채팅 서랍 사용 예시. 마지막으로 연 채팅의 제목 오른쪽에 시계가 표시됩니다." width="400" /></a><br />
  채팅 서랍 사용 예시. <br />마지막으로 연 채팅의 제목 오른쪽에 시계가 표시됩니다.
</p>

#### 🖱️ PC에서 이름 바꾸기와 삭제

채팅 제목을 <b>우클릭</b>하면 작은 작업 메뉴가 열립니다.<br />여기서 채팅방을 고정하거나 고정을 해제하고, 이름을 바꾸거나 삭제할 수 있습니다.

빠르게 이름을 바꾸거나 삭제하고 싶을 때는 채팅 제목에 마우스를 올리거나 키보드 포커스를 옮기면 오른쪽에 나타나는 연필과 휴지통 버튼을 눌러도 됩니다.
#### 📱 모바일에서 이름 바꾸기와 삭제

채팅 제목을 <b>길게 누르거나</b> 오른쪽의 <b>⋯</b> 버튼을 누르면 작은 작업 메뉴가 열립니다.<br />여기서 채팅방을 고정하거나 고정을 해제하고, 이름을 바꾸거나 삭제할 수 있습니다.

<p align="center">
  <a href="assets/readme/notion-mobile/06-chat-sort.png"><img src="assets/readme/notion-mobile/06-chat-sort.png" alt="채팅 리스트 정렬하기" width="400" /></a><br />
  채팅 리스트 정렬하기
</p>

<p align="center">
  <a href="assets/readme/notion-mobile/07-chat-actions.png"><img src="assets/readme/notion-mobile/07-chat-actions.png" alt="채팅방 고정, 이름 변경 및 삭제" width="400" /></a><br />
  채팅방 고정, 이름 변경 및 삭제
</p>

---

### 4. 메모를 남기고 자주 쓰는 캐릭터를 고정합니다

#### ✍️ 메모

정보 영역은 테마 UI 배경색에 테두리색을 20% 섞어 사용하며 그리드에서는 둥근 초상화 아래쪽과 연결됩니다.<br />메모는 한 단계 진한 테마색으로 구분하고, 상단 Folio 제목과 검색·태그·정렬·보기 조작부는 분리합니다.<br />태그 배경은 정보 영역의 배경색에 테마 밑줄 색을 섞고, 글씨에는 살짝 부드럽게 조절한 본문색을 사용합니다.<br />메모를 누르면 최대 100자의 짧은 메모를 남길 수 있습니다.<br />메모에 입력한 줄바꿈은 저장됩니다.<br />기본형과 초상화형 카드에서는 최대 2줄, 미니멀과 목록 보기에서는 한 줄이 보입니다.

캐릭터의 버전이나 AU, 간단한 구별 메모를 적기 좋습니다.
#### 📌 고정

PC에서는 초상화를 우클릭하고, 모바일에서는 길게 눌러 상단에 고정하거나 고정을 해제할 수 있습니다.

검색과 태그 조건에 맞는 캐릭터 안에서 고정 캐릭터가 먼저 표시됩니다.<br />고정한 캐릭터에만 사진 밖에 작은 핀이 붙습니다.

<p align="center">
  <a href="assets/readme/notion-mobile/08-portrait-and-memo.png"><img src="assets/readme/notion-mobile/08-portrait-and-memo.png" alt="초상화형의 고정 표시와 테마 색상의 정보 영역" width="400" /></a><br />
  초상화형의 고정 표시와 테마 색상의 정보 영역
</p>

---

### 5. 확장 관리에서 화면을 조절합니다

Folio의 화면 언어는 SillyTavern UI 언어를 자동으로 따릅니다.

확장 설정은 세 영역으로 나뉩니다.

- <b>공통 설정:</b> Folio 활성화, 세팅 데이터 정리. 버튼 옆 ⓘ로 정리 범위를 확인할 수 있습니다.
- <b>PC / 모바일:</b> 원하는 기기 영역을 펼쳐 설정하세요. 접속 중인 기기가 처음에 펼쳐지고 글씨 크기는 맨 위에 있습니다.
- 화면 관련 설정은 PC와 모바일에서 각각 기억합니다. 기존 공통값은 기기별로 변경하기 전까지 그대로 적용됩니다.

#### 🖼️ 초상화

- 화질: 저화질 썸네일 / 고화질 원본 (기본값: 고화질)
- 비율: 세로형 / 정사각형 (기본값: 세로형).<br />세로형은 기본형과 초상화형에서 2:3, 미니멀에서 4:5로 표시합니다.<br />정사각형을 고르면 1:1로 표시합니다.
#### 🗂️ PC와 모바일 배치

- <b>카드 스타일</b>은 기본 / 미니멀 / 초상화 중에서 고릅니다.<br />기본은 초상화 아래에 정보가 있고, 미니멀은 초상화와 정보가 더 촘촘하게 배치됩니다.<br />초상화형은 그리드에서 사진 오른쪽 아래에 이름표를 보여 줍니다.
- 가로 개수는 PC 2\~7개, 모바일 1\~5개 중에서 고릅니다.<br />추천값은 PC / 모바일 순으로 기본 4 / 2개, 미니멀 5 / 3개, 초상화 3 / 2개입니다.<br />기존에 저장한 가로 개수는 기본 스타일에서 이어받습니다.
- 세로 줄 수: 1\~8줄 (기본값: 4줄)
- 한 페이지에 보이는 캐릭터 수는 가로 개수 × 세로 줄 수로 자동 계산합니다.
- 메모, 태그, 이어하기 버튼, 최근 대화 캐릭터의 표시 여부와 가로 개수는 기기와 스타일에 따라 각각 기억합니다.<br /><b>최근 대화 캐릭터 표시</b>는 기본으로 꺼져 있습니다.
- 메인에서 고른 그리드와 목록 보기는 PC와 모바일에서 각각 기억합니다. 화면 너비가 아닌 브라우저의 기기 정보로 배치 설정을 선택하며, 좁은 화면의 버튼 배치는 기존처럼 화면 너비에 맞춰 조절됩니다.
- 페이지당 채팅 개수: PC와 모바일 각각의 드롭다운에서 5 / 10 / 15 / 20개 중 선택합니다. 기본값은 5개입니다.
#### 📄 글씨와 모서리

- 글씨 크기: PC와 모바일 각각 60%~150% (10% 단위, 기본값 100%). 기존 공통 설정값은 각 기기의 초기값으로 유지합니다.
- 모서리: 각지게 / 라운드 (기본값: 라운드)
- 글씨 크기는 카드 정보와 메모, 최근 대화 캐릭터, 메인 검색창 글씨, 채팅 서랍, 메뉴에 적용됩니다.<br />Folio 제목과 확장 설정 영역 자체는 커지지 않습니다.

<p align="center">
  <a href="assets/readme/notion-mobile/09-device-settings-v1622.svg"><img src="assets/readme/notion-mobile/09-device-settings-v1622.svg" alt="모바일 설정을 펼친 모습 (안내 그림)" width="400" /></a><br />
  모바일 설정을 펼친 모습 (안내 그림)
</p>

<p align="center">
  <a href="assets/readme/notion-mobile/10-common-settings-v1622.svg"><img src="assets/readme/notion-mobile/10-common-settings-v1622.svg" alt="공통 설정에서 데이터 정리 안내를 펼친 모습 (안내 그림)" width="400" /></a><br />
  공통 설정에서 데이터 정리 안내를 펼친 모습 (안내 그림)
</p>

#### Folio 저장 데이터를 완전히 정리하려면

Folio를 삭제하거나 다시 설치해도 실리태번 확장 설정에 저장된 Folio 정보는 남아 있을 수 있습니다.<br />완전히 초기화하려면 아래 순서대로 진행해 주세요.

1. <b>확장 관리 → Folio</b>를 펼칩니다.
2. 공통 설정에서 <b>세팅 데이터 정리</b>를 누릅니다. 버튼 옆 정보 아이콘으로 삭제되는 데이터와 유지되는 데이터를 확인할 수 있습니다.
3. 확인창에서 정리 범위를 확인한 뒤 진행합니다.

> <b>정리되는 것:</b> 초상화 화질과 비율, PC와 모바일 각각의 카드 스타일, 보기 방식, 가로 개수, 표시 옵션, 기기별 세로 줄 수, 페이지당 채팅 수, 글씨 크기, 모서리, 캐릭터와 채팅 정렬, 고정 목록, 메모
>
> <b>그대로 남는 것:</b> 캐릭터, 채팅, 태그, 초상화 등 기존의 실리태번 데이터

---

## 메인을 들어엎는데 로딩 구동을 어떻게 가볍게 유지할 수 있음?

폴리오는 실리태번이 메인 진입 때 이미 올려 둔 캐릭터 목록과 태그 정보, 정렬에 필요한 경량 정보만으로 첫 화면을 만듭니다.

### 🏠 메인 화면

첫 화면에서는 채팅 목록 API나 JSONL 본문을 읽지 않습니다.<br />현재 페이지의 캐릭터 카드만 만들고, 화면 가까이에 들어온 초상화부터 지연 로딩합니다.<br />다음 페이지의 카드는 페이지를 넘기기 전까지 만들지 않습니다.
### 🚪 캐릭터를 눌렀을 때

서랍을 열거나 이어하기를 누를 때 해당 캐릭터의 채팅 파일명 목록만 1회 가져옵니다.<br />닫았다 다시 열면 새 목록을 확인하기 위해 다시 1회 요청합니다.<br />제목 정렬과 페이지 이동은 이미 받은 목록으로 처리하므로 추가 요청이 없습니다.<br />이름 변경이나 삭제에 성공한 뒤에는 결과를 반영하려고 같은 경량 파일명 목록만 1회 다시 확인합니다.
### 💾 저장하는 것

메모, 고정 목록, 캐릭터와 채팅 정렬값, 확장 설정의 변수값(기기별 스타일과 보기, 화질, 페이지, 글씨, 모서리 등)을 실리태번 확장 설정에 저장합니다.<br />처음 기본값을 보여 줄 때는 따로 저장하지 않습니다.
### 🪶 저장하지 않는 것

검색어, 선택한 태그, 현재 페이지 번호, 채팅 파일명 목록, 이미지 사본과 채팅 JSONL 본문은 저장하지 않습니다.<br />같은 세션에서 채팅을 나와 메인으로 돌아오면 검색어, 태그, 정렬, 페이지는 유지됩니다.

> 채팅방 목록을 보여 주기 위해 본문, 마지막 메시지, 메시지 수, 용량과 수정 시각을 읽지 않습니다.<br />최근 대화 영역도 실리태번이 이미 불러온 캐릭터 정보로 표시합니다.<br />채팅 제목이나 이어하기를 눌러 실제로 들어갈 때는 당연히 실리태번이 선택한 채팅 JSONL을 엽니다.

---

## 깔기 전에 읽어!

> <b>확장 첫 구동 때는 캐시가 없어서 이미지 로딩에 시간이 걸릴 수 있습니다.</b>
>
> 이후에는 브라우저의 일반 이미지 캐시 덕분에 더 빨리 보일 수 있습니다.
>
> +초상화 픽셀이 깨지지 않게 하려고 기본값을 원본 이미지로 설정했습니다.<br />따라서 Folio가 없는 것과 로딩 비용이 완전히 같다고 할 수는 없습니다.<br />다만 여러 채팅 JSONL을 읽는 병목과는 급이 다릅니다.<br />카드 UI를 먼저 만든 뒤 화면 가까이에 들어온 이미지부터 불러옵니다.

> 기기 사양이 낮아서 이미지 로딩을 더 가볍게 하고 싶다면 <br /><b>확장 관리 → Folio → PC 또는 모바일 → 초상화 화질 → 저화질 썸네일</b> 선택!<br />모바일에선 봐줄 만합니다.
>
> PC나 모바일의 가로 개수와 기기별 세로 줄 수를 줄여 한 페이지의 캐릭터 수를 낮추는 것도 도움이 됩니다.

> 메모와 고정 목록, 설정값은 실리태번 설정 파일에 정말 정말 작은 용량을 추가합니다.<br />채팅 목록이나 이미지 사본을 쌓는 구조는 아닙니다.

---

## 앞으로도 구현되지 않을 기능

1. <b>캐릭터를 채팅방 개수순으로 정렬하는 기능</b>

   채팅방 개수를 확인하려면 전 캐릭터의 목록을 각각 조회해야 하므로 제외했습니다.<br />(이미 메모리에 있는 대화량 정보로 정렬하는 기능은 있습니다.)

2. <b>채팅방을 진짜 최근 대화순으로 정렬하는 기능</b>

   가벼운 파일명 목록에는 수정 시각이 없습니다.<br />날짜를 얻으려고 채팅 정보를 더 읽으면 Folio의 존재 이유와 어긋나므로 제목 오름차순/내림차순만 지원합니다.

3. <b>캐릭터를 눌렀을 때 정보와 그리팅이 먼저 뜨는 기능</b>

   채팅방 진입까지 단계가 늘어납니다.<br />제대로 구현하려면 번역을 넣거나 캐릭터 탭의 기능을 거의 다 가져와야 하는데, 메인 페이지를 직관적이고 가볍게 쓰려고 만든 Folio의 존재 이유와 어긋납니다.<br /><s>캐릭터 수정은 캐릭터 탭에서!</s>

4. <b>전체 캐릭터의 채팅을 한꺼번에 검색하는 기능</b>

   Folio에서는 <b>선택한 캐릭터의 채팅방 제목 검색</b>을 이미 지원합니다.<br />다만 모든 캐릭터의 채팅을 한 화면에 모아 일괄 검색하는 기능은 제공하지 않습니다.<br />채팅 중심으로 관리하려면 챗리스트 확장을 추천드립니다.<br />두 확장은 모두 메인 화면을 바꾸므로 함께 사용하면 충돌할 수 있습니다.

   메인 화면에서 캐릭터가 아니라 채팅을 직관적으로 나열해서 보고 싶은 분께는 챗리스트를 추천드립니다!

5. <b>별도의 Folio 테마</b>

   모서리 디자인을 제외하면 실리태번의 테마 폰트와 색상 변수와 연동됩니다.<br />로딩을 느리게 할 만한 별도 테마 기능은 추가하지 않습니다.<br />(CSS 좀 더 넣는다고 느리게 만드는 것은 아니지만 충돌 요소 자체를 최소화하기 위한 선택입니다)

<b>Folio는 가능한 한 실리태번이 메인 진입 때 이미 불러온 정보만으로 첫 화면을 만들기 때문에, 채팅을 미리 읽는 것과 관련된 기능은 앞으로도 추가할 계획이 없습니다.</b>

---

## 예상 Q&A

<details>
<summary>1. Folio를 깔고 느려졌어요. 어떡하죠?</summary>

뻥치지 마!<br />는 장난이고 Folio를 비활성화한 뒤 실리태번을 다시 열었을 때 속도가 확연히 빨라지는지 확인해 주세요.

실제로 빨라진다면 이미지 렌더링을 기기가 버거워하고 있을 가능성이 있습니다.<br />초상화 화질을 저화질로 내리고, 가로 개수나 세로 줄 수를 줄여 주세요.

또는 검색과 태그를 입력했을 때 느려질 수도 있습니다.<br />이것도 일반적인 환경에선 발생하지 않지만 다운받은 캐릭터가 수천...에 가까운 숫자일 경우 메모리를 뒤지느라 잠시 버거워할 수는 있습니다. 

요약:<br />가능성 1) 폴리오 없이도 원래 느릴 수도... <br />가능성 2) 서버 성능이 안 좋아서 원본 초상화 렌더링을 못 견디는 것일 수도...<br />가능성 3) 캐릭터가 너무 많아서(수천) <b>검색할 때</b> 잠시 버벅거리는 것일 수도...

</details>

<details>
<summary>2. 특정 테마에서 깨져요. 어떡하죠?</summary>

실리태번 기본 테마 기준으로 정상 구동됨을 확인했습니다.<br />하지만 메인에 여러 CSS가 얹혀 있거나 메인 화면을 크게 바꾸는 별도 확장을 함께 쓰면 당연히 깨질 수도 있습니다.

모든 커스텀 조합까지는... 저의 권한 밖입니다...

</details>

<details>
<summary>3. CSS로 색이나 디자인을 바꿔도 되나요?</summary>

저는 최대한 가볍고 모든 환경에 잘 연동되게 하려고 기존 테마를 계승하게 해 둔 것뿐이고, 얼마든지 취향대로 고쳐 쓰셔도 괜찮습니다.<br />사실은 저도 메인에서 폴리오를 제외하고는 모두 가리는 CSS를 이미 사용 중입니다.<br />앞으로도 좋은 거 있으면 내게도 공유해 달라.

</details>

<details>
<summary>4. 본문 예시 사진처럼 최근 채팅 없이 폴리오만 보이게 하고 싶어요</summary>

```css
/* 메인 화면의 기본 Recent Chats 패널 전체 숨기기 */
#chat > .welcomePanel {
    display: none !important;
}
```

톱니바퀴 세팅 이후에 가리셔야 합니다!

</details>

---

## Copyright & License

Copyright © 2026 AmbasaS2<br />
Licensed under the GNU Affero General Public License v3.0.<br />
[Full license text](LICENSE)

### 디버그 로그

확장 설정 맨 아래에 있는 **디버그 로그** 버튼을 눌러주세요.

설정창 안에서 펼쳐지지 않고 실리태번의 별도 팝업으로 열립니다.

일반, 경고, 오류 중 필요한 기록을 골라 보세요.<br />
새로고침으로 최신 기록을 확인하고, 로그 복사로 전체 기록을 공유할 수 있습니다.

최대 200건만 페이지 메모리에 남으며 새로고침하면 사라집니다.<br />
대화 원문, 프롬프트, API 키는 기록하지 않습니다.
