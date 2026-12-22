# 🗂️ Folio | 폴리오

[English](#english) | [한국어](#korean)

**📖 [English guide & interactive preview](https://ambasas2.github.io/en/folio.html) | [한국어 사용 설명서 및 체험](https://ambasas2.github.io/ko/folio.html)**

<a name="english"></a>

## English

Select the question mark in Folio settings for help finding characters and chats.

A character-first welcome screen for SillyTavern. Browse portraits, search and filter by tags, pin characters, leave notes, and manage saved chats.

**Install:** SillyTavern → Extensions → Install extension

```txt
https://github.com/AmbasaS2/folio
```

When no chat is selected, click a character's portrait or name to open the chat drawer. Adjust the desktop and mobile layouts in extension settings.

On SillyTavern 1.20.0+, the character search field shows a person icon by default; click it to switch to the comments icon, type a query and press Search or Enter. Up to 50 matching character/group chats are shown with matching excerpts when available, five per page. Use the previous/next buttons and page count below the results; paging sends no additional search request. Opening the mode or typing does not query the server; the search runs only when submitted and may take longer with large chat libraries. No index or extra files are created. Character and drawer-title search remain unchanged; older SillyTavern versions keep their original search. Native persona lock changes update an open connection view without replacing draft edits.

Enabling Folio automatically sets both Recent Chats limits to 1 and hides the native welcome panel. Disable Folio to restore the previous limits (unless changed elsewhere). No manual CSS is required. This reduces native welcome-screen chat requests; Folio does not accelerate other SillyTavern loading.

On SillyTavern 1.20.0 or newer, character/persona translation JSON uses a readable name and the existing identity hash. Existing hash-only files for known people are migrated once after app startup and removed only after the new JSON is verified. No locator TXT files are created. Older SillyTavern versions keep hash-only filenames and can read previously created locators if present; they do not scan for migration. Non-ASCII labels are normalized/romanized or escaped because ST requires ASCII upload names. Keep a full user-files backup and avoid downgrading ST after using named files; older hosts cannot discover a renamed file without its previous locator. Close other older Folio sessions before updating.

🐞 Bug reports: copy Debug logs from the bottom of the extension settings.

<a name="korean"></a>

## 한국어

폴리오 설정에서 물음표를 누르면 캐릭터와 채팅을 찾는 방법을 볼 수 있습니다.

실리태번 메인 화면을 캐릭터 초상화 중심으로 바꾸는 확장입니다. 검색, 태그, 고정, 메모와 채팅 관리를 지원합니다.

**설치:** 실리태번 → 확장 관리 → 확장 설치

```txt
https://github.com/AmbasaS2/folio
```

채팅이 선택되지 않은 메인 화면에서 캐릭터 초상화나 이름을 누르면 채팅 서랍이 열립니다. 확장 설정에서 PC와 모바일 화면을 각각 조절할 수 있습니다.

실리태번 1.20.0 이상에서는 캐릭터 검색창 내부에 인물 아이콘이 기본으로 표시됩니다. 인물 아이콘을 누르면 채팅 아이콘으로 바뀌며, 다시 누르면 인물 검색으로 돌아갑니다. 채팅 모드에서 검색어를 입력하고 검색 버튼 또는 Enter를 누르면 최대 50개의 캐릭터·그룹 채팅과 일치하는 문구가 페이지당 5개씩 표시됩니다. 하단의 이전·다음 버튼과 페이지 번호로 이동하며 페이지를 넘겨도 추가 검색 요청은 발생하지 않습니다. 검색 모드를 열거나 입력하는 것만으로 서버를 조회하지 않으며, 채팅이 많으면 검색 시간이 길어질 수 있습니다. 검색용 인덱스나 별도 파일을 생성하지 않습니다. 기존 캐릭터 검색과 서랍의 제목 검색은 유지됩니다. 구버전에서는 기존 검색만 표시됩니다. 실리태번 기본 페르소나 연결 변경 시 열려 있는 연결 화면에 반영하며 편집 중인 문장은 그대로 유지합니다.

Folio를 활성화하면 Recent Chats의 두 표시 개수가 1로 설정되고 기본 웰컴 패널이 숨겨집니다. 비활성화하면 다른 곳에서 변경하지 않은 기존 설정이 복원됩니다. 별도의 CSS 설정은 필요하지 않습니다. 기본 메인 화면의 채팅 로딩 부담을 줄이는 기능이며, 다른 원인의 로딩 속도를 개선하지는 않습니다.

실리태번 1.20.0 이상에서는 캐릭터 및 페르소나 번역 JSON의 파일명에 이름과 기존 고유 식별자가 표시됩니다. 이전 해시 파일은 로딩 완료 후 최초 1회 변환되며, 새 JSON의 전체 내용이 일치하는지 확인한 뒤 기존 파일을 제거합니다. TXT 위치 정보 파일은 생성하지 않습니다. 1.19.1 이하에서는 기존 해시 파일명을 유지하며, 이전에 생성된 위치 정보가 있다면 기존 데이터를 읽는 데만 사용합니다. 구버전에서는 시작 시 변환 작업도 실행하지 않습니다. 실리태번의 ASCII 파일명 제한으로 한글은 로마자로, 그 외 일부 문자는 안전한 코드로 표기됩니다. 폴더 전체를 백업하고 이름이 포함된 파일 사용 후 실리태번을 다운그레이드하지 마세요. 업데이트 전에는 이전 Folio를 실행 중인 다른 접속창을 닫아 주세요.

🐞 오류 제보: 확장 설정 맨 아래의 디버그 로그를 복사해 주세요.

## License

Copyright © 2026 AmbasaS2  
GNU Affero General Public License v3.0 ([LICENSE](LICENSE), [NOTICE](NOTICE)).

**Settings migration:** Remove only legacy extension settings whose live and saved copies match exactly; leave differing or unverified values intact.
