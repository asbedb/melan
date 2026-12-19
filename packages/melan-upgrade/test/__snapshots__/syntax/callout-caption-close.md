---
title: Embeds and captions right before a callout closes
---

A `caption:` line, an embed or a bare image straight before the closing `:::` stays part of the
callout, and the callout closes there.

:::note
![A placeholder](placeholder-inline-1.jpg)
caption: The last line of the callout
:::

:::tip
A captioned image, with another callout straight after:

![A placeholder](placeholder-inline-2.jpg)
caption: Still inside the tip
:::
:::important
Straight after the tip.
:::

:::warning
<https://youtu.be/rv3Yq-B8qp4>
:::

:::caution
<https://codepen.io/your-name/pen/abcDEF>
:::

This paragraph is outside every callout.
