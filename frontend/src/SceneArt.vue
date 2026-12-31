<!-- 知华科技（上海如静知华信息科技有限公司） · https://www.zhuatech.cn/ · 商业授权微信 zhuatech / zhuatech2 -->
<script setup>
defineProps({ gate: { type: String, required: true } });
</script>
<template>
  <svg viewBox="0 0 100 100" aria-hidden="true">
    <rect
      width="100"
      height="100"
      :fill="{ A: '#dcecf9', B: '#ffedd6', C: '#dcf2ee', D: '#e4e9f6' }[gate]"
    />
    <path
      fill="#fff"
      opacity=".76"
      d="M0 65V32L16 21V32L33 21V32L50 21V32H68L70 6H79L81 32H85L86 14H94L95 32H100V65Z"
    />
    <path fill="#364e68" d="M0 74H100V100H0Z" />
    <path
      stroke="#b3c5d1"
      stroke-width="2"
      stroke-dasharray="12 7"
      d="M0 89H100"
    />
    <g
      v-if="gate === 'A' || gate === 'B'"
      :transform="gate === 'A' ? 'translate(100 0) scale(-1 1)' : ''"
    >
      <rect
        x="7"
        y="31"
        width="56"
        height="32"
        rx="1"
        :fill="gate === 'A' ? '#1d67a5' : '#d0671c'"
      />
      <path
        stroke="#fff"
        opacity=".35"
        stroke-width="2"
        d="M13 35v24M20 35v24M27 35v24M34 35v24M41 35v24M48 35v24M55 35v24"
      />
      <path fill="#19334f" d="M6 64H94V72H6Z" />
      <path fill="#f6ae35" d="M66 37H82L94 55V67H65Z" />
      <path fill="#2d4f6f" d="M71 41H80L89 54H71Z" />
      <path fill="#fff" d="M89 60H94V64H89Z" />
      <g v-for="x in [17, 32, 76]" :key="x">
        <circle :cx="x" cy="72" r="7.6" fill="#162d41" />
        <circle :cx="x" cy="72" r="3.4" fill="#c5d4df" />
      </g>
      <path
        d="M36 19H68M59 12L69 19L59 26"
        :stroke="gate === 'A' ? '#1668a6' : '#ab4a10'"
        stroke-width="4"
        fill="none"
      />
    </g>
    <g v-else-if="gate === 'C'">
      <path fill="#218979" d="M9 55L16 29H42L49 55ZM12 58H57V72H10Z" />
      <path fill="#d8f5ff" d="M19 33H38L42 51H15Z" />
      <path
        fill="#19354e"
        d="M27 33H30V52H27ZM50 23H55V72H50ZM56 59H94V63H56Z"
      />
      <rect x="60" y="33" width="30" height="25" fill="#d9953b" />
      <path fill="#ffe0a7" d="M72 33H78V47H72Z" />
      <circle
        v-for="x in [19, 44]"
        :key="x"
        :cx="x"
        cy="71"
        r="8"
        fill="#203343"
      />
      <path
        d="M74 27V10M66 18L74 10L82 18"
        stroke="#218979"
        stroke-width="4"
        fill="none"
      />
    </g>
    <g v-else>
      <path fill="#314f84" d="M7 13H93V20H7ZM12 20H18V72H12ZM82 20H88V72H82Z" />
      <path d="M31 18V35M68 18V35" stroke="#243849" stroke-width="2" />
      <rect x="24" y="33" width="52" height="23" fill="#dc7134" />
      <path
        d="M32 36V53M39 36V53M46 36V53M53 36V53M60 36V53M67 36V53"
        stroke="#ffaf68"
        stroke-width="3"
      />
      <path fill="#182f47" d="M20 64H79V70H20Z" />
      <circle
        v-for="x in [30, 43, 70]"
        :key="x"
        :cx="x"
        cy="72"
        r="6"
        fill="#13293d"
      />
    </g>
  </svg>
</template>
