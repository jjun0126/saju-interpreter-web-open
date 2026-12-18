<!-- ============================================================
  홈(랜딩) 페이지: 도토리 사주 랜딩 목업(dotori-saju-landing-mockup v0.1) 이식판 (2026-07-18).

  구성 (목업 순서 그대로, 430px 단일 컬럼 세로 스택)
  1) 히어로: eyebrow + 헤드라인 + 서브카피 + 주 버튼 + 진입 카드 2x2.
     - 주 버튼 "등록한 사주 보기"는 로그인 여부로 갈린다.
       로그인: /profiles 로 이동(NuxtLink). 비로그인: 카카오 로그인 리다이렉트 버튼 +
       카카오 계정으로 시작한다는 보조 문구 한 줄.
     - 주 버튼 아래는 목업의 도토리 단면 일러스트 자리였는데,
       그 공간을 네 칸으로 나눈 진입 카드로 바꿨다(2026-07-19).
       왼쪽 위 사주 보기 / 오른쪽 위 궁합 보기 / 왼쪽 아래 수다방 / 오른쪽 아래 실험실.
       카드 묶음은 components/home/HomeEntryCardGrid.vue 가 담당하고,
       각 칸 그림은 24x24 도트(HomeEntryPixelScene)로 그린다 —
       기존 도토리 캐릭터 스프라이트와 같은 픽셀 톤을 유지하기 위해서다.
       기존 "궁합 먼저 보기" 보조 링크와 "무엇이든 물어보세요" 채팅 진입 행은
       각각 궁합 보기 카드 / 수다방 카드로 흡수해 진입점 중복을 없앴다.
       실험실은 페이지가 아직 없어 "준비중" 배지로 비활성 표시만 한다.
  2) 상품 3탭: 나의 도토리 / 우리의 숲 / 오늘의 도토리. 탭 상태는 ref 메모리로만 관리
     (브라우저 저장소 사용 금지). 목업의 role=tablist/tab 접근성 구조를 유지한다.
  3) 톤 전환(풀이 미리보기): 카피 + 미리보기 카드(생년월일 헤더, 원국 미니 표,
     오행 분포 차트, 세리프 본문). 수치와 글자는 목업 SAMPLE 값 그대로다.
  4) 브랜드 파운데이션: 토큰 스와치 그리드 2줄(브랜드 핵심 5색 / 오행 5색) +
     타이포그래피 샘플 2장(진입 산세리프 / 풀이 세리프). 처음에는 디자인 문서용
     섹션이라 뺐었지만, 목업 구성이 잘려 미완처럼 보인다는 지적을 받아
     목업 그대로 되살렸다(2026-07-18). 스와치 hex 는 전역 --dotori-* 토큰과 동일값.
  5) 푸터: 서비스명 한 줄 + 브랜드 요약 한 줄. 목업의 "브랜드 방향 목업 v0.1"
     같은 목업 메타 표기는 제품 화면에 맞지 않아 서비스명("도토리사주")으로 바꿨다.

  목업 대비 의도적으로 뺀 것
  - top-navigation: 전역 레이아웃(default.vue)의 헤더(로고 + 햄버거)가 대체한다.

  SSR 주의: 인증 토큰은 클라이언트에만 있어 서버는 항상 비로그인으로 렌더한다.
  auth.client.ts 플러그인이 하이드레이션 전에 세션을 복원하므로, 로그인 분기 영역을
  그대로 SSR 하면 서버/클라이언트 렌더가 갈려 하이드레이션 미스매치가 난다.
  레이아웃(2026-07-11)과 동일하게 로그인 분기 영역만 ClientOnly 로 감싸고,
  fallback 에는 비로그인 모양의 주 버튼을 그려 화면이 비어 보이지 않게 한다.

  색상은 전역 :root 의 --dotori-* 토큰만 사용한다(목업의 --color-* 를 전부 치환).
  ============================================================ -->
<template>
  <div>
    <!-- ============================================================
         1. 히어로: 브랜드 첫인상 + 핵심 진입 버튼
         ============================================================ -->
    <section class="hero-section">
      <h1 class="hero-headline">
        <span class="hero-eyebrow-label">사주 풀이 · 운세 · 궁합</span>
        도토리 사주
      </h1>
      <TodayFortuneCard />
      <div class="hero-button-row">
        <!-- 로그인 분기 영역: 서버는 항상 비로그인으로 렌더하므로 ClientOnly 로 감싼다.
             fallback 은 비로그인 모양과 동일한 주 버튼(클릭 핸들러 없음, 마운트 직후 실제 버튼으로 교체). -->
        <ClientOnly>
          <!-- 로그인 상태: 명식 목록으로 바로 이동 -->
          <NuxtLink
            v-if="authStore.isLoggedIn"
            to="/profiles"
            class="hero-primary-button"
          >
            등록한 사주 보기
          </NuxtLink>

          <!-- 비로그인 상태: 공용 로그인 화면에서 수단을 고른다. -->
          <template v-else>
            <button
              type="button"
              class="hero-primary-button"
              @click="openLogin('/profiles')"
            >
              등록한 사주 보기
            </button>
          </template>

          <template #fallback>
            <button type="button" class="hero-primary-button">
              등록한 사주 보기
            </button>
          </template>
        </ClientOnly>
      </div>

      <!-- 히어로 진입 카드 2x2:
           목업의 도토리 단면 일러스트가 있던 자리를 네 칸(사주 보기 / 궁합 보기 /
           수다방 / 실험실)으로 나눈 진입부다.
           사주 보기·수다방은 로그인 분기가 있어 ClientOnly 로 감싸고,
           fallback 에는 같은 그리드를 비로그인 모양(isLoggedIn=false)으로 그려
           서버/클라이언트 렌더가 어긋나지 않게 한다. -->
      <div class="hero-entry-grid-wrapper">
        <ClientOnly>
          <HomeEntryCardGrid
            :is-logged-in="authStore.isLoggedIn"
            :menu="homeMenuItems"
            :product-access-status-by-product-id="productAccessStatusByProductId"
            :product-entry-pending="isOpeningProduct"
            @request-login="openLogin()"
            @select-product="handleSajuProductSelection"
          />
          <template #fallback>
            <HomeEntryCardGrid
              :is-logged-in="false"
              @request-login="openLogin()"
            />
          </template>
        </ClientOnly>
      </div>
    </section>

    <!-- ============================================================
         2. 상품 3탭: 나 / 관계 / 오늘 정보 구조 (목업의 3탭 차용)
         탭 상태는 activeProductTabPanelId ref 하나로만 관리한다.
         ============================================================ -->
    <section v-if="IS_PRODUCT_TABS_SECTION_VISIBLE" class="product-tabs-section">
      <div class="product-tab-list" role="tablist" aria-label="도토리 사주 상품 종류">
        <button
          v-for="tabDefinition in productTabDefinitions"
          :id="tabDefinition.tabButtonId"
          :key="tabDefinition.panelId"
          type="button"
          role="tab"
          class="product-tab-button"
          :class="{ 'tab-active': activeProductTabPanelId === tabDefinition.panelId }"
          :aria-selected="activeProductTabPanelId === tabDefinition.panelId"
          :aria-controls="tabDefinition.panelId"
          @click="activeProductTabPanelId = tabDefinition.panelId"
        >
          {{ tabDefinition.tabLabel }}
        </button>
      </div>

      <!-- 패널 1: 본인 풀이 -->
      <div
        v-show="activeProductTabPanelId === 'panel-my-reading'"
        id="panel-my-reading"
        class="product-tab-panel"
        role="tabpanel"
        aria-labelledby="tab-my-reading"
      >
        <div>
          <h2 class="product-panel-title">나의 도토리</h2>
          <div class="product-panel-title-underline"></div>
          <p class="product-panel-description">
            내 안의 씨앗은 어떤 나무가 되려는 걸까요?<br />
            타고난 기질과 강점, 채워야 할 기운까지.<br />
            남과 비교하며 답답했던 나를<br />
            여덟 글자에서부터 다시 읽어봅니다.
          </p>
        </div>
        <div class="product-panel-illustration">
          <!-- 패널 1 일러스트: 도토리에서 돋아난 새싹 (장식용이라 스크린리더에서 숨긴다) -->
          <svg width="220" height="200" viewBox="0 0 220 200" aria-hidden="true">
            <ellipse cx="110" cy="182" rx="72" ry="10" fill="#E4D7C0" />
            <path d="M110 178 C82 178 66 156 66 128 L154 128 C154 156 138 178 110 178 Z" fill="#8C5A2E" />
            <path d="M62 118 C62 102 84 90 110 90 C136 90 158 102 158 118 C158 126 152 132 142 132 L78 132 C68 132 62 126 62 118 Z" fill="#55361A" />
            <path d="M110 90 L110 58" stroke="#74912F" stroke-width="7" stroke-linecap="round" />
            <path d="M110 62 C110 46 96 38 82 40 C84 56 96 64 110 62 Z" fill="#74912F" />
            <path d="M110 54 C110 40 124 32 138 34 C136 50 124 58 110 54 Z" fill="#8AA843" />
          </svg>
        </div>
      </div>

      <!-- 패널 2: 관계, 궁합 -->
      <div
        v-show="activeProductTabPanelId === 'panel-relationship'"
        id="panel-relationship"
        class="product-tab-panel"
        role="tabpanel"
        aria-labelledby="tab-relationship"
      >
        <div>
          <h2 class="product-panel-title">우리의 숲</h2>
          <div class="product-panel-title-underline"></div>
          <p class="product-panel-description">
            연인, 가족, 친구, 동료.<br />
            서로 다른 두 나무가 만나면 어떤 숲이 될까요?<br />
            부딪히는 계절과 기대어 좋은 방향을<br />
            두 사람의 여덟 글자로 함께 살핍니다.
          </p>
        </div>
        <div class="product-panel-illustration">
          <!-- 패널 2 일러스트: 서로 기울어 만나는 두 그루 나무 -->
          <svg width="220" height="200" viewBox="0 0 220 200" aria-hidden="true">
            <ellipse cx="110" cy="184" rx="84" ry="10" fill="#E4D7C0" />
            <path d="M74 180 C74 140 84 116 100 96" stroke="#7A4E22" stroke-width="10" stroke-linecap="round" fill="none" />
            <path d="M146 180 C146 144 138 120 122 100" stroke="#8C5A2E" stroke-width="10" stroke-linecap="round" fill="none" />
            <circle cx="104" cy="82" r="26" fill="#74912F" />
            <circle cx="84" cy="96" r="17" fill="#74912F" />
            <circle cx="124" cy="92" r="16" fill="#8AA843" />
            <circle cx="124" cy="86" r="22" fill="#8AA843" opacity="0.9" />
            <circle cx="142" cy="100" r="15" fill="#74912F" />
            <path d="M107 130 C110 126 116 126 119 130 C122 134 119 139 113 142 C107 139 104 134 107 130 Z" fill="#C25A14" />
          </svg>
        </div>
      </div>

      <!-- 패널 3: 오늘의 운세 -->
      <div
        v-show="activeProductTabPanelId === 'panel-today'"
        id="panel-today"
        class="product-tab-panel"
        role="tabpanel"
        aria-labelledby="tab-today"
      >
        <div>
          <h2 class="product-panel-title">오늘의 도토리</h2>
          <div class="product-panel-title-underline"></div>
          <p class="product-panel-description">
            다람쥐가 도토리를 모으듯,<br />
            하루 한 알씩 오늘의 기운을 확인하세요.<br />
            매일의 날씨 같은 운의 흐름을 알면<br />
            우산을 챙길지 소풍을 갈지 정할 수 있으니까요.
          </p>
        </div>
        <div class="product-panel-illustration">
          <!-- 패널 3 일러스트: 차곡차곡 쌓인 도토리 세 알 -->
          <svg width="220" height="200" viewBox="0 0 220 200" aria-hidden="true">
            <ellipse cx="110" cy="182" rx="80" ry="10" fill="#E4D7C0" />
            <g transform="translate(60 118)">
              <path d="M25 52 C13 52 6 43 6 30 L44 30 C44 43 37 52 25 52 Z" fill="#B0782F" />
              <path d="M4 24 C4 15 13 9 25 9 C37 9 46 15 46 24 C46 28 43 31 38 31 L12 31 C7 31 4 28 4 24 Z" fill="#7A4E22" />
            </g>
            <g transform="translate(112 118)">
              <path d="M25 52 C13 52 6 43 6 30 L44 30 C44 43 37 52 25 52 Z" fill="#8C5A2E" />
              <path d="M4 24 C4 15 13 9 25 9 C37 9 46 15 46 24 C46 28 43 31 38 31 L12 31 C7 31 4 28 4 24 Z" fill="#55361A" />
            </g>
            <g transform="translate(86 62)">
              <path d="M25 52 C13 52 6 43 6 30 L44 30 C44 43 37 52 25 52 Z" fill="#C25A14" />
              <path d="M4 24 C4 15 13 9 25 9 C37 9 46 15 46 24 C46 28 43 31 38 31 L12 31 C7 31 4 28 4 24 Z" fill="#7A4E22" />
              <rect x="21" y="0" width="8" height="12" rx="4" fill="#7A4E22" />
            </g>
          </svg>
        </div>
      </div>
    </section>

    <!-- ============================================================
         3. 톤 전환: 진입은 친근하게, 풀이는 진지하게 (풀이 미리보기)
         ============================================================ -->
    <section v-if="IS_READING_PREVIEW_SECTION_VISIBLE" class="reading-tone-section">
      <div class="reading-tone-grid">
        <div class="reading-tone-copy">
          <span class="section-eyebrow">풀이 미리보기</span>
          <h2 class="reading-tone-title">모든 풀이에는<br />근거 글자가 붙어요</h2>
          <p class="reading-tone-description">
            이 말이 내 사주 어느 글자에서 나왔는지
            확인하면서 읽을 수 있어요. 감으로 쓰는 풀이가 아니라서
            같은 사주면 같은 근거가 나와요.
          </p>
        </div>

        <!-- 풀이 미리보기 카드: 여기서부터 세리프 톤으로 전환 -->
        <div class="reading-preview-card">
          <div class="reading-preview-header">
            <span class="preview-birth-info">1993년 1월 26일 · 오전 6시 30분</span>
            <span class="preview-sample-badge">SAMPLE</span>
          </div>

          <!-- 원국 미니 표: 글자 색은 각 글자의 오행을 따른다 (목업 SAMPLE 원국 그대로) -->
          <div class="four-pillars-table">
            <div
              v-for="pillarColumn in samplePillarColumns"
              :key="pillarColumn.columnLabel"
              class="pillar-column"
            >
              <div class="pillar-column-label">{{ pillarColumn.columnLabel }}</div>
              <div class="pillar-character">
                <span :style="{ color: pillarColumn.heavenlyStemColorValue }">{{ pillarColumn.heavenlyStemCharacter }}</span><br />
                <span :style="{ color: pillarColumn.earthlyBranchColorValue }">{{ pillarColumn.earthlyBranchCharacter }}</span>
              </div>
            </div>
          </div>

          <!-- 오행 분포 차트: 여덟 글자 기준, 값은 직접 레이블 (수치/바 폭 목업 그대로) -->
          <div class="element-chart-title">오행 분포 (여덟 글자 기준)</div>
          <div class="element-distribution-chart">
            <div
              v-for="distributionRow in sampleElementDistributionRows"
              :key="distributionRow.elementLabel"
              class="element-chart-row"
            >
              <span class="element-chart-label">
                <span
                  class="element-chart-swatch"
                  :style="{ background: distributionRow.elementColorValue }"
                ></span>{{ distributionRow.elementLabel }}
              </span>
              <div class="element-chart-track">
                <div
                  class="element-chart-bar"
                  :style="{ width: distributionRow.barWidthPercentText, background: distributionRow.elementColorValue }"
                ></div>
              </div>
              <span class="element-chart-value">{{ distributionRow.characterCount }}</span>
            </div>
          </div>

          <!-- 풀이 본문 미리보기: 세리프(--dotori-font-reading)로 톤 전환 -->
          <div class="reading-preview-body">
            한겨울 축월에 태어난 갑목입니다. 물이 넉넉해 뿌리는
            깊게 내렸으나, 원국에 <span class="reading-emphasis">불이 한 점도 보이지 않습니다</span>.
            얼어 있는 땅을 녹여 줄 온기가 관건이니,
            화 기운이 들어오는 시기와 방향을 이 풀이에서 자세히 다룹니다.
          </div>
        </div>
      </div>
    </section>

    <!-- ============================================================
         4. 브랜드 파운데이션: 토큰 스와치 그리드 + 타이포그래피 샘플
         목업의 마지막 콘텐츠 섹션. 브랜드가 쓰는 색/글꼴 언어를 카드로 전시한다.

         2026-08-03: PG(토스페이먼츠) 상점 심사를 앞두고 비활성화했다.
         사유와 되살리는 방법은 아래 script 의 IS_BRAND_FOUNDATION_SECTION_VISIBLE 주석 참조.
         ============================================================ -->
    <section v-if="IS_BRAND_FOUNDATION_SECTION_VISIBLE" class="foundation-section">
      <h2 class="foundation-title">브랜드 파운데이션</h2>
      <p class="foundation-note">
        아래 토큰 이름을 그대로 Figma Variables에 등록하면 코드와 디자인이 같은 언어를 씁니다.
        오행 5색은 색각 이상 시뮬레이션과 배경 대비 검증을 통과한 값입니다.
      </p>

      <!-- 스와치 그리드: 1줄 = 브랜드 핵심 5색, 2줄 = 오행 5색 (목업 순서 그대로).
           카드 = 색 견본(위) + 토큰명/hex 표기(아래). 색 견본은 스와치 데이터의
           hex 를 인라인 스타일로 칠한다 — 이 섹션은 토큰 "값 자체"를 전시하는 곳이라
           var() 참조가 아니라 hex 원문을 그대로 보여 주는 것이 목적에 맞다. -->
      <div
        v-for="swatchRow in brandTokenSwatchRows"
        :key="swatchRow.rowName"
        class="token-swatch-grid"
      >
        <div
          v-for="swatchDefinition in swatchRow.swatchList"
          :key="swatchDefinition.tokenName"
          class="token-swatch-card"
        >
          <div
            class="token-swatch-color"
            :class="{ 'swatch-color-with-divider': swatchDefinition.hasBottomDividerLine }"
            :style="{ background: swatchDefinition.hexValue }"
          ></div>
          <div class="token-swatch-meta">
            <div class="token-swatch-name">{{ swatchDefinition.tokenName }}</div>
            <div class="token-swatch-hex">{{ swatchDefinition.hexValue }}</div>
          </div>
        </div>
      </div>

      <!-- 타이포그래피 샘플: 진입(산세리프) / 풀이(세리프) 두 톤의 실물 견본 -->
      <div class="typography-sample-row">
        <div class="typography-sample-card">
          <div class="typography-sample-role">FONT-ENTRY · 산세리프 · 진입/탐색 화면</div>
          <div class="typography-sample-entry">도토리 한 알에는 참나무 한 그루가</div>
        </div>
        <div class="typography-sample-card">
          <div class="typography-sample-role">FONT-READING · 세리프 · 풀이/결과 화면</div>
          <div class="typography-sample-reading">한겨울 축월에 태어난 갑목입니다</div>
        </div>
      </div>
    </section>

    <!-- ============================================================
         5. 푸터: 서비스명 + 브랜드 요약 (목업 메타 표기만 서비스 문구로 교체)

         2026-08-03: 4번 블록과 같은 이유로 비활성화했다.
         "웜톤 팔레트 · 도토리-나무 메타포 · 진입 산세리프 / 풀이 세리프" 는 디자인 스펙 언어이지
         이용자에게 하는 말이 아니다. 사업자 정보와 면책 고지는 전역 레이아웃(default.vue)의
         하단 고지가 담당하므로, 이 블록이 없어도 초기화면에 빠지는 법정 표시사항은 없다.
         되살리는 방법은 IS_MOCKUP_BRAND_FOOTER_VISIBLE 주석 참조.
         ============================================================ -->
    <footer v-if="IS_MOCKUP_BRAND_FOOTER_VISIBLE" class="page-footer">
      <span>도토리 사주</span>
      <span>웜톤 팔레트 · 도토리-나무 메타포 · 진입 산세리프 / 풀이 세리프</span>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { useHomeProductAccess } from "@/composables/home/useHomeProductAccess";
import { useProductEntryPurchase } from "@/composables/interpretation/useProductEntryPurchase";
import { useRepresentativeProfile } from "@/composables/profile/useRepresentativeProfile";
import { ref } from "vue";
import { useAuthStore } from "@/stores/useAuthStore";
import {
  brandTokenSwatchRows,
  sampleElementDistributionRows,
  samplePillarColumns,
} from "@/data/dotori/homeShowcaseSampleData";
import HomeEntryCardGrid from "@/components/home/HomeEntryCardGrid.vue";
import TodayFortuneCard from "@/components/todayFortune/TodayFortuneCard.vue";
/**
 * 브랜드 파운데이션 섹션(랜딩 4번 블록)을 화면에 그릴지 여부.
 *
 * 왜 껐나 (2026-08-03):
 * - 이 섹션은 디자인 토큰 문서다. 색 견본 10장에 `element-wood`, `#74912F` 같은
 *   토큰 이름과 hex 원문이 찍히고, 안내 문구가 "Figma Variables에 등록하면" 으로 시작한다.
 *   제품을 사러 온 사람이 아니라 디자이너에게 하는 말이다.
 * - PG(토스페이먼츠) 상점 심사에서 심사관이 랜딩을 끝까지 내려 본다. 개발 문서용 블록이
 *   초기화면 하단에 노출되면 아직 작업 중인 사이트로 읽힐 수 있다. 심사 점검표에
 *   이 항목이 명시돼 있지는 않으나, 켜 두어서 얻는 것과 반려 시 잃는 것(재심사 대기)이
 *   비교가 되지 않는다.
 * - 지우지 않고 플래그로 끈 이유: 이 섹션은 처음에 뺐다가 "목업이 잘려 미완처럼 보인다" 는
 *   지적을 받아 되살린 이력이 있다(2026-07-18). 같은 판단이 또 뒤집힐 수 있으므로
 *   마크업 · CSS · 스와치 데이터를 그대로 두고 노출 여부만 한 곳에서 제어한다.
 *
 * 다시 켜려면: 이 값을 true 로 바꾸면 된다. 다른 수정은 필요 없다.
 *
 * 앞으로:
 * - 브랜드 디자인 철학은 도토리 랩스(법인) 소개 페이지로 옮기는 방향을 검토 중이다.
 *   옮기고 나면 이 섹션과 아래 CSS(4. 브랜드 파운데이션 블록),
 *   `@/data/dotori/homeShowcaseSampleData` 의 brandTokenSwatchRows 를 함께 정리한다.
 */
/**
 * 상품 3탭 섹션(랜딩 2번 블록: 나의 도토리 / 우리의 숲 / 오늘의 도토리)을 화면에 그릴지 여부.
 *
 * 왜 껐나 (2026-08-03):
 * - 히어로의 진입 카드가 이미 같은 서비스로 가는 입구다. 그 아래에서 같은 것을 탭으로
 *   다시 소개하면 진입점이 두 벌이 되고, 방문자는 어느 쪽을 눌러야 하는지 판단해야 한다.
 * - 이 섹션의 카피와 일러스트는 목업에서 그대로 가져온 소개 문구다. 실제 서비스 화면으로
 *   이어지는 링크가 없어서, 눌러도 아무 일도 일어나지 않는 탭이 세 개 놓여 있는 상태였다.
 * - 랜딩을 히어로와 진입 카드까지로 끊는다. 그 아래는 전부 목업 잔재라 함께 껐다.
 *
 * 다시 켜려면: 이 값을 true 로 바꾼다. 마크업, CSS, productTabDefinitions,
 * activeProductTabPanelId 는 그대로 두었다.
 */
const IS_PRODUCT_TABS_SECTION_VISIBLE = false;
/**
 * 풀이 미리보기 섹션(랜딩 3번 블록)을 화면에 그릴지 여부.
 *
 * 왜 껐나 (2026-08-03):
 * - 이 섹션의 원국과 오행 분포는 목업에서 가져온 고정 SAMPLE 값이다.
 *   1993년 1월 26일 생의 명식이 실제 계산 결과인 것처럼 보이지만 하드코딩된 숫자다.
 *   화면에 SAMPLE 배지를 달아 두긴 했으나, 초기화면에서 제품 기능을 소개하는 자리에
 *   가짜 데이터가 놓여 있는 구조 자체가 오해를 만든다.
 * - PG 상점 심사에서 심사관이 초기화면을 끝까지 내려 본다. 실제 서비스가 아닌
 *   전시용 데이터가 남아 있으면 준비 중인 사이트로 읽힌다. 아래 두 블록을 끈 이유와 같다.
 *
 * 남겨 둔 것: 히어로(진입 카드)와 상품 3탭. 둘 다 실제 서비스로 이어지는 안내다.
 *
 * 다시 켜려면: 이 값을 true 로 바꾸면 된다. 마크업과 CSS, samplePillarColumns /
 * sampleElementDistributionRows 데이터는 그대로 두었다.
 */
const IS_READING_PREVIEW_SECTION_VISIBLE = false;
const IS_BRAND_FOUNDATION_SECTION_VISIBLE = false;

/**
 * 랜딩 하단의 목업 브랜드 푸터(5번 블록)를 화면에 그릴지 여부.
 *
 * 왜 껐나 (2026-08-03):
 * - 표시 내용이 "웜톤 팔레트 · 도토리-나무 메타포 · 진입 산세리프 / 풀이 세리프" 다.
 *   디자인 결정을 요약한 문장이지 서비스를 쓰러 온 사람에게 하는 말이 아니다.
 *   목업의 "브랜드 방향 목업 v0.1" 메타 표기를 서비스명으로만 바꿔 남겨 둔 흔적이다.
 * - 위 브랜드 파운데이션 섹션과 같은 이유로 함께 끈다. 하나만 끄면 심사관은 결국
 *   법적 푸터 바로 위에서 같은 성격의 문구를 본다.
 *
 * 법정 표시사항에는 영향이 없다:
 * - 전자상거래법 제10조가 초기화면에 요구하는 상호 · 대표자 · 주소 · 전화 · 사업자등록번호 ·
 *   약관 링크는 전역 레이아웃(app/layouts/default.vue)의 하단 고지가 그린다.
 *   이 블록은 그 위에 얹힌 브랜드 문구일 뿐이라 꺼도 빠지는 항목이 없다.
 *
 * 다시 켜려면: 이 값을 true 로 바꾸면 된다.
 */
const IS_MOCKUP_BRAND_FOOTER_VISIBLE = false;

// 로그인 여부 분기와 공용 로그인 화면 진입에 쓴다.
const authStore = useAuthStore();

function openLogin(redirect = "/"): void {
  void navigateTo({ path: "/login", query: { redirect } });
}

// 홈 진입 카드 구성(노출/순서/라벨)을 백엔드에서 받아 온다. 실패하면 그리드가 내장 기본 타일로 동작한다.
const { homeMenuItems, productAccessStatusByProductId } = useHomeProductAccess();
const { representativeProfile, loadRepresentativeProfile } = useRepresentativeProfile();
const { profilePath } = useSajuServiceRoutes();
const { isOpeningProduct, openSajuProduct } = useProductEntryPurchase();

interface HomeProductSelection {
  targetProductId: number | null;
  homeMenuEntryId: number | null;
}

async function handleSajuProductSelection(entry: HomeProductSelection): Promise<void> {
  if (entry.targetProductId === null) return;
  if (!authStore.isLoggedIn) {
    openLogin("/");
    return;
  }
  const profile = representativeProfile.value ?? await loadRepresentativeProfile();
  if (!profile) {
    // 상품 구매 대상을 고르는 책임을 일반 명식 목록에 섞지 않는다. 대표 명식이 없으면
    // 평소 명식 목록으로 안내하고, 사용자가 명식을 열거나 대표로 정한 뒤 홈에서 다시 산다.
    await navigateTo("/profiles");
    return;
  }
  // 카드가 그려질 때 대표 명식 조회가 아직 끝나지 않았으면 entry.route 는 /profiles 일 수 있다.
  // 클릭 시 확정한 대표 명식으로 목적지를 다시 만들어, 기존 구매자는 해당 통변으로 바로
  // 들어가고 미구매자는 같은 대표 명식의 결제 선택창을 열도록 홈 진입만 일관되게 고정한다.
  const tileQuery = entry.homeMenuEntryId === null ? "" : `&tile=${entry.homeMenuEntryId}`;
  const destination = `${profilePath(profile.sajuProfileId)}?product=${entry.targetProductId}${tileQuery}`;
  await openSajuProduct({
    profileId: profile.sajuProfileId,
    productId: entry.targetProductId,
    homeMenuEntryId: entry.homeMenuEntryId,
    destination,
  });
}

// ============================================================
// 상품 3탭 상태
// - 탭/패널의 짝은 목업의 data-panel-id 체계를 그대로 가져왔다.
// - 상태는 이 ref 하나뿐이며 브라우저 저장소(localStorage 등)에는 절대 저장하지 않는다.
//   새로고침하면 항상 첫 탭(나의 도토리)으로 돌아온다.
// ============================================================
type ProductTabPanelId = "panel-my-reading" | "panel-relationship" | "panel-today";

interface ProductTabDefinition {
  // 패널 요소의 id (aria-controls 대상)
  panelId: ProductTabPanelId;
  // 탭 버튼 요소의 id (패널의 aria-labelledby 대상)
  tabButtonId: string;
  // 탭 버튼에 표시할 상품 이름
  tabLabel: string;
}

const productTabDefinitions: readonly ProductTabDefinition[] = [
  { panelId: "panel-my-reading", tabButtonId: "tab-my-reading", tabLabel: "나의 도토리" },
  { panelId: "panel-relationship", tabButtonId: "tab-relationship", tabLabel: "우리의 숲" },
  { panelId: "panel-today", tabButtonId: "tab-today", tabLabel: "오늘의 도토리" },
];

const activeProductTabPanelId = ref<ProductTabPanelId>("panel-my-reading");

</script>

<style scoped>
/* ============================================================
   랜딩 전용 스타일.
   - 앱 프레임이 max-width 430px 고정이라, 목업의 모바일(@media 430px 이하)
     규칙 값을 기본값으로 이식했다 (데스크탑 2컬럼 그리드는 쓰지 않는다).
   - 색은 전역 :root 의 --dotori-* 토큰만 사용한다.
   - 가로 여백은 레이아웃 main 의 px-4 가 담당하므로 섹션은 세로 여백만 갖는다.
   ============================================================ */

/* ---------- 1. 히어로 ---------- */
.hero-section {
  /* 목업 모바일은 상단 28px 이지만, 전역 헤더 + 레이아웃 py-6 여백이 이미 있어 12px 로 줄였다. */
  padding: 12px 0 56px;
}

.hero-eyebrow-label {
  display: block;
  font-size: 13px;
  font-weight: 700;
  color: var(--dotori-accent-orange);
  letter-spacing: 0.12em;
  line-height: 1.5;
  margin-bottom: 16px;
}

.hero-headline {
  font-size: 31px;
  font-weight: 800;
  line-height: 1.32;
  letter-spacing: -0.02em;
  color: var(--dotori-text-primary);
  margin-bottom: 14px;
}

.headline-accent {
  color: var(--dotori-accent-orange);
}

/* 모바일 목업 규칙: 버튼 행은 세로 스택 + 풀폭 버튼 */
.hero-button-row {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 14px;
  margin-bottom: 20px;
}

/* 주 버튼: 로그인 시 NuxtLink(a), 비로그인 시 button 으로 렌더되므로 두 태그 모두를 커버한다. */
.hero-primary-button {
  display: block;
  width: 100%;
  background: var(--dotori-brand-brown);
  color: var(--dotori-text-on-brand);
  border: none;
  padding: 16px 0;
  border-radius: 6px;
  font-size: 16px;
  font-weight: 700;
  font-family: inherit;
  text-align: center;
  text-decoration: none;
  cursor: pointer;
  transition: background 0.15s ease;
}

.hero-primary-button:hover {
  background: var(--dotori-brand-brown-deep);
}

/* 진입 카드 2x2: 주 버튼과 한 덩어리로 붙지 않도록 위쪽 여백을 조금 더 둔다.
   (버튼 바로 아래 붙으면 "버튼 + 카드"가 한 묶음처럼 읽혀 그림이 눌려 보인다.) */
.hero-entry-grid-wrapper {
  margin-top: 12px;
}

/* ---------- 2. 상품 3탭 ---------- */
.product-tabs-section {
  padding: 16px 0 56px;
}

/* 탭 줄: 진한 외곽선 하나로 묶인 3등분 세그먼트 (목업 그대로) */
.product-tab-list {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  border: 1.5px solid var(--dotori-text-primary);
  border-radius: 4px;
  overflow: hidden;
}

.product-tab-button {
  padding: 14px 4px;
  font-size: 13.5px;
  font-weight: 700;
  font-family: inherit;
  cursor: pointer;
  border: none;
  background: var(--dotori-line-tan);
  color: var(--dotori-text-secondary);
  border-left: 1.5px solid var(--dotori-text-primary);
}

.product-tab-button:first-child {
  border-left: none;
}

/* 활성 탭만 흰 배경 + 진한 글자로 도드라진다 */
.product-tab-button.tab-active {
  background: var(--dotori-surface-white);
  color: var(--dotori-text-primary);
}

/* 패널: 모바일 목업 규칙 — 설명 위, 일러스트 아래 단일 컬럼 중앙 정렬.
   표시/숨김은 v-show 가 인라인 display:none 으로 처리한다. */
.product-tab-panel {
  display: grid;
  grid-template-columns: 1fr;
  gap: 20px;
  padding: 36px 4px 8px;
  text-align: center;
}

.product-panel-title {
  font-size: 24px;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--dotori-text-primary);
  margin-bottom: 8px;
}

/* 제목 아래 주황 밑줄 장식 */
.product-panel-title-underline {
  width: 44px;
  height: 3px;
  background: var(--dotori-accent-orange);
  margin: 12px auto 18px;
  border-radius: 2px;
}

.product-panel-description {
  font-size: 15px;
  color: var(--dotori-text-secondary);
}

.product-panel-illustration {
  display: flex;
  justify-content: center;
}

.product-panel-illustration svg {
  width: 170px;
  max-width: 100%;
  height: auto;
}

/* ---------- 3. 톤 전환 (풀이 미리보기) ---------- */
.reading-tone-section {
  padding: 32px 0 64px;
}

/* 목업 데스크탑은 2컬럼이지만 앱 프레임에서는 항상 단일 컬럼 스택 */
.reading-tone-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 28px;
}

.section-eyebrow {
  display: block;
  font-size: 13px;
  font-weight: 700;
  color: var(--dotori-accent-orange);
  letter-spacing: 0.12em;
  margin-bottom: 14px;
}

.reading-tone-title {
  font-size: 25px;
  font-weight: 800;
  line-height: 1.35;
  letter-spacing: -0.02em;
  color: var(--dotori-text-primary);
  margin-bottom: 18px;
}

.reading-tone-description {
  font-size: 15px;
  color: var(--dotori-text-secondary);
}

/* 풀이 미리보기 카드: 여기서부터 세리프 톤으로 전환 */
.reading-preview-card {
  background: var(--dotori-surface-white);
  border-radius: 6px;
  padding: 22px 18px;
  box-shadow: 0 2px 24px rgba(56, 42, 27, 0.08);
  border: 1px solid var(--dotori-line-tan);
}

.reading-preview-header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 8px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--dotori-line-tan);
  margin-bottom: 18px;
}

/* 생년월일 텍스트부터 풀이 톤(세리프)을 쓴다 */
.preview-birth-info {
  font-family: var(--dotori-font, "Pretendard", sans-serif);
  font-size: 14px;
  font-weight: 600;
  color: var(--dotori-text-primary);
}

.preview-sample-badge {
  font-size: 11px;
  font-weight: 700;
  color: var(--dotori-text-muted);
  border: 1px solid var(--dotori-line-tan-strong);
  border-radius: 6px;
  padding: 3px 10px;
  letter-spacing: 0.08em;
}

/* 사주 원국 미니 표 */
.four-pillars-table {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
  margin-bottom: 22px;
}

.pillar-column {
  background: var(--dotori-surface-warm-tint);
  border-radius: 6px;
  padding: 10px 4px 12px;
  text-align: center;
  border: 1px solid var(--dotori-line-tan);
}

.pillar-column-label {
  font-size: 10.5px;
  font-weight: 600;
  color: var(--dotori-text-muted);
  margin-bottom: 6px;
  letter-spacing: 0.06em;
}

/* 원국 글자: 세리프 + 글자별 오행색(인라인 스타일) */
.pillar-character {
  font-family: var(--dotori-font, "Pretendard", sans-serif);
  font-size: 22px;
  font-weight: 700;
  line-height: 1.35;
}

/* 오행 분포 미니 바 차트: 막대는 가늘게, 데이터 끝만 둥글게, 값은 직접 레이블 */
.element-chart-title {
  font-size: 13px;
  font-weight: 700;
  color: var(--dotori-text-secondary);
  margin-bottom: 12px;
  letter-spacing: 0.04em;
}

.element-chart-row {
  display: grid;
  grid-template-columns: 56px 1fr 20px;
  gap: 8px;
  align-items: center;
  margin-bottom: 9px;
}

.element-chart-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--dotori-text-primary);
  display: flex;
  align-items: center;
  gap: 6px;
}

.element-chart-swatch {
  width: 9px;
  height: 9px;
  border-radius: 3px;
  display: inline-block;
}

.element-chart-track {
  height: 10px;
  background: var(--dotori-surface-warm-tint);
  border-radius: 4px;
  overflow: hidden;
  position: relative;
}

.element-chart-bar {
  height: 100%;
  border-radius: 0 4px 4px 0;
  transition: opacity 0.15s ease;
}

.element-chart-row:hover .element-chart-bar {
  opacity: 0.8;
}

.element-chart-value {
  font-size: 13px;
  font-weight: 700;
  color: var(--dotori-text-secondary);
  text-align: right;
}

/* 풀이 본문: 세리프, 넉넉한 행간으로 진지한 톤 전달 */
.reading-preview-body {
  font-family: var(--dotori-font, "Pretendard", sans-serif);
  font-size: 15px;
  line-height: 1.85;
  color: var(--dotori-text-primary);
  border-top: 1px solid var(--dotori-line-tan);
  padding-top: 18px;
  margin-top: 20px;
}

.reading-emphasis {
  color: var(--dotori-accent-orange);
  font-weight: 700;
}

/* ---------- 4. 브랜드 파운데이션 ---------- */
.foundation-section {
  padding: 8px 0 64px;
}

/* 목업은 .foundation-section h2 요소 셀렉터지만, 파일 컨벤션대로 명시 클래스를 준다 */
.foundation-title {
  font-size: 21px;
  font-weight: 800;
  color: var(--dotori-text-primary);
  margin-bottom: 6px;
}

.foundation-note {
  font-size: 14px;
  color: var(--dotori-text-secondary);
  margin-bottom: 28px;
}

/* 스와치 그리드: 목업 데스크탑은 5열 고정이지만 430px 프레임에서는
   목업 모바일 규칙(104px 최소 폭 자동 채움) 그대로 2~3열로 줄바꿈된다. */
.token-swatch-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(104px, 1fr));
  gap: 10px;
  margin-bottom: 12px;
}

.token-swatch-card {
  background: var(--dotori-surface-white);
  border-radius: 6px;
  border: 1px solid var(--dotori-line-tan);
  overflow: hidden;
}

/* 색 견본 영역: 실제 색은 스와치 데이터의 hex 인라인 스타일이 칠한다 */
.token-swatch-color {
  height: 44px;
}

/* 크림처럼 카드 흰 배경과 잘 구분되지 않는 밝은 견본에만 얹는 하단 구분선 */
.token-swatch-color.swatch-color-with-divider {
  border-bottom: 1px solid var(--dotori-line-tan);
}

.token-swatch-meta {
  padding: 10px 12px;
}

.token-swatch-name {
  font-size: 11.5px;
  font-weight: 700;
  color: var(--dotori-text-primary);
  overflow-wrap: break-word;
  line-height: 1.4;
}

.token-swatch-hex {
  font-size: 11px;
  color: var(--dotori-text-muted);
  font-family: var(--dotori-font, "Pretendard", sans-serif);
}

/* 타이포그래피 샘플: 목업 데스크탑은 2열이지만 프레임 폭에서는 세로 스택 */
.typography-sample-row {
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
  margin-top: 16px;
}

.typography-sample-card {
  background: var(--dotori-surface-white);
  border-radius: 6px;
  border: 1px solid var(--dotori-line-tan);
  padding: 22px 24px;
}

.typography-sample-role {
  font-size: 11.5px;
  font-weight: 700;
  color: var(--dotori-text-muted);
  letter-spacing: 0.08em;
  margin-bottom: 10px;
}

/* 진입 톤 견본: 산세리프(전역 기본 글꼴)의 굵은 헤드라인 */
.typography-sample-entry {
  font-size: 18px;
  font-weight: 800;
  color: var(--dotori-text-primary);
}

/* 풀이 톤 견본: 여기만 세리프로 톤 전환 */
.typography-sample-reading {
  font-family: var(--dotori-font, "Pretendard", sans-serif);
  font-size: 17px;
  font-weight: 600;
  color: var(--dotori-text-primary);
}

/* ---------- 5. 푸터 ---------- */
/* 목업 데스크탑은 좌우 배치(space-between)지만,
   430px 프레임에서는 목업 모바일 규칙대로 세로 스택 + 6px 간격이다. */
.page-footer {
  border-top: 1px solid var(--dotori-line-tan);
  padding: 22px 0 40px;
  font-size: 13px;
  color: var(--dotori-text-muted);
  display: flex;
  flex-direction: column;
  gap: 6px;
}
</style>
