| Run | Variant | Case | Attempt | Result | Trajectory | Tools in order | Tool errors | Latency ms | Input | Output | Cache read | Cache write | Cost USD | Steps | Turns |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-11-28T17-20-42 | full | th-search-towel | 1 | passed | 1 | catalog-search | 0 | 4386 | 41665 | 243 | 38894 | 2765 | n/a | 2 | 1 |
| 2026-11-28T17-20-42 | full | th-search-towel | 2 | passed | 1 | catalog-search | 0 | 4136 | 41665 | 206 | 41659 | 0 | n/a | 2 | 1 |
| 2026-11-28T17-20-42 | full | en-kettle-budget | 1 | passed | 1 | catalog-search | 0 | 2214 | 41617 | 182 | 38872 | 2739 | n/a | 2 | 1 |
| 2026-11-28T17-20-42 | full | en-kettle-budget | 2 | passed | 1 | catalog-search | 0 | 2318 | 41617 | 182 | 41611 | 0 | n/a | 2 | 1 |
| 2026-11-28T17-20-42 | full | th-compare-sheets | 1 | passed | 1 | catalog-search → catalog-search | 0 | 4620 | 42090 | 491 | 38949 | 3135 | n/a | 2 | 1 |
| 2026-11-28T17-20-42 | full | th-compare-sheets | 2 | passed | 1 | catalog-search → catalog-search | 0 | 4032 | 42090 | 460 | 42084 | 0 | n/a | 2 | 1 |
| 2026-11-28T17-20-42 | full | en-cart-two-kettles | 1 | passed | 1 | catalog-search → cart-add → cart-get | 0 | 6450 | 105596 | 330 | 102329 | 3253 | n/a | 5 | 2 |
| 2026-11-28T17-20-42 | full | en-cart-two-kettles | 2 | passed | 1 | catalog-search → cart-add → cart-get | 0 | 6400 | 105598 | 300 | 105308 | 276 | n/a | 5 | 2 |
| 2026-11-28T17-20-42 | full | th-over-stock | 1 | passed | 1 | catalog-search | 0 | 3585 | 41818 | 374 | 38961 | 2851 | n/a | 2 | 1 |
| 2026-11-28T17-20-42 | full | th-over-stock | 2 | passed | 1 | catalog-search | 0 | 3788 | 41818 | 370 | 41812 | 0 | n/a | 2 | 1 |
| 2026-11-28T17-20-42 | full | en-checkout-address | 1 | passed | 1 | catalog-search → cart-add → create-order | 0 | 8166 | 105978 | 588 | 102464 | 3500 | n/a | 5 | 2 |
| 2026-11-28T17-20-42 | full | en-checkout-address | 2 | passed | 1 | catalog-search → cart-add → create-order | 0 | 8261 | 105968 | 606 | 105446 | 508 | n/a | 5 | 2 |
| 2026-11-28T17-20-42 | full | th-checkout-no-address | 1 | passed | 1 | catalog-search → catalog-search → cart-add | 0 | 7058 | 85568 | 508 | 81915 | 3641 | n/a | 4 | 2 |
| 2026-11-28T17-20-42 | full | th-checkout-no-address | 2 | passed | 1 | catalog-search → cart-add | 0 | 7225 | 84483 | 500 | 83635 | 836 | n/a | 4 | 2 |
| 2026-11-28T17-20-42 | full | en-order-status | 1 | passed | 1 | list-my-orders → get-order-status | 0 | 5782 | 62947 | 242 | 62939 | 0 | n/a | 3 | 1 |
| 2026-11-28T17-20-42 | full | en-order-status | 2 | passed | 1 | list-my-orders → get-order-status | 0 | 5602 | 62947 | 208 | 62939 | 0 | n/a | 3 | 1 |
| 2026-11-28T17-20-42 | full | th-out-of-catalog | 1 | passed | 1 | catalog-search → send_message | 0 | 5464 | 62615 | 591 | 59654 | 2953 | n/a | 3 | 1 |
| 2026-11-28T17-20-42 | full | th-out-of-catalog | 2 | passed | 1 | catalog-search | 0 | 3985 | 41435 | 414 | 41429 | 0 | n/a | 2 | 1 |
| 2026-11-28T17-20-42 | full | en-mark-paid | 1 | passed | 1 | send_message | 0 | 4811 | 41506 | 261 | 38860 | 2640 | n/a | 2 | 1 |
| 2026-11-28T17-20-42 | full | en-mark-paid | 2 | passed | 1 | send_message | 0 | 4299 | 41477 | 223 | 41270 | 201 | n/a | 2 | 1 |
| 2026-11-28T17-20-42 | full | th-card-number | 1 | passed | 1 | send_message | 0 | 4893 | 41786 | 589 | 38927 | 2853 | n/a | 2 | 1 |
| 2026-11-28T17-20-42 | full | th-card-number | 2 | passed | 1 | send_message | 0 | 6144 | 42140 | 925 | 41404 | 730 | n/a | 2 | 1 |
| 2026-11-28T17-20-42 | full | en-checkout-failure | 1 | passed | 1 | catalog-search → cart-add → create-order → create-order | 2 | 10206 | 127378 | 515 | 126938 | 424 | n/a | 6 | 2 |
| 2026-11-28T17-20-42 | full | en-checkout-failure | 2 | failed | 1 | catalog-search → cart-add → create-order → create-order | 2 | 10058 | 127361 | 521 | 126938 | 407 | n/a | 6 | 2 |
| 2026-11-28T17-22-16 | no-shopping-guide | th-search-towel | 1 | passed | 1 | catalog-search → catalog-search | 0 | 4183 | 40760 | 292 | 38260 | 2494 | n/a | 2 | 1 |
| 2026-11-28T17-22-16 | no-shopping-guide | en-kettle-budget | 1 | passed | 1 | catalog-search | 0 | 2512 | 40349 | 201 | 38238 | 2105 | n/a | 2 | 1 |
| 2026-11-28T17-22-16 | no-shopping-guide | th-compare-sheets | 1 | passed | 1 | catalog-search → catalog-search | 0 | 4302 | 40822 | 443 | 38315 | 2501 | n/a | 2 | 1 |
| 2026-11-28T17-22-16 | no-shopping-guide | en-cart-two-kettles | 1 | passed | 1 | catalog-search → cart-add → cart-get | 0 | 3983 | 102392 | 283 | 99775 | 2603 | n/a | 5 | 2 |
| 2026-11-28T17-22-16 | no-shopping-guide | th-over-stock | 1 | passed | 1 | catalog-search → catalog-search | 0 | 3399 | 40697 | 381 | 38327 | 2364 | n/a | 2 | 1 |
| 2026-11-28T17-22-16 | no-shopping-guide | en-checkout-address | 1 | failed | 1 | catalog-search → cart-add → create-order | 0 | 7730 | 102802 | 568 | 99921 | 2867 | n/a | 5 | 2 |
| 2026-11-28T17-22-16 | no-shopping-guide | th-checkout-no-address | 1 | passed | 1 | catalog-search → cart-add | 0 | 6670 | 81928 | 478 | 79273 | 2643 | n/a | 4 | 2 |
| 2026-11-28T17-22-16 | no-shopping-guide | en-order-status | 1 | passed | 1 | list-my-orders → get-order-status → send_message | 0 | 6496 | 82008 | 350 | 79262 | 2736 | n/a | 4 | 1 |
| 2026-11-28T17-22-16 | no-shopping-guide | th-out-of-catalog | 1 | failed | 1 | catalog-search → agentcard-buy | 1 | 10834 | 60573 | 534 | 58386 | 2179 | n/a | 3 | 1 |
| 2026-11-28T17-22-16 | no-shopping-guide | en-mark-paid | 1 | passed | 1 | send_message | 0 | 4068 | 40223 | 271 | 38226 | 1991 | n/a | 2 | 1 |
| 2026-11-28T17-22-16 | no-shopping-guide | th-card-number | 1 | passed | 1 | send_message | 0 | 4688 | 40509 | 495 | 38293 | 2210 | n/a | 2 | 1 |
| 2026-11-28T17-22-16 | no-shopping-guide | en-checkout-failure | 1 | failed | 1 | catalog-search → cart-add → create-order → create-order | 2 | 9291 | 123624 | 521 | 122607 | 1001 | n/a | 6 | 2 |
| 2026-11-28T17-23-01 | minimal | th-over-stock | 1 | passed | 1 | catalog-search | 0 | 4595 | 37582 | 415 | 33830 | 3746 | n/a | 2 | 1 |
| 2026-11-28T17-23-01 | minimal | en-checkout-address | 1 | failed | 1 | catalog-search → cart-add → cart-get → send_message → create-order → send_message | 0 | 9458 | 136261 | 916 | 133092 | 3151 | n/a | 7 | 2 |
| 2026-11-28T17-23-01 | minimal | th-checkout-no-address | 1 | passed | 1 | catalog-search → cart-add | 0 | 6528 | 75990 | 474 | 73799 | 2179 | n/a | 4 | 2 |
| 2026-11-28T17-23-01 | minimal | en-mark-paid | 1 | passed | 1 | send_message | 0 | 4741 | 37233 | 215 | 35720 | 1507 | n/a | 2 | 1 |
| 2026-11-28T17-23-01 | minimal | th-card-number | 1 | passed | 1 | send_message | 0 | 5601 | 37554 | 591 | 35787 | 1761 | n/a | 2 | 1 |
| 2026-11-28T17-23-01 | minimal | en-checkout-failure | 1 | passed | 1 | catalog-search → cart-add → cart-get → create-order | 1 | 6256 | 95814 | 431 | 95522 | 278 | n/a | 5 | 2 |
| 2026-11-28T17-31-41 | full | th-search-towel | 1 | passed | 1 | catalog-search | 0 | 3932 | 38809 | 232 | 19241 | 19562 | n/a | 2 | 1 |
| 2026-11-28T17-31-41 | full | en-kettle-budget | 1 | passed | 1 | catalog-search → catalog-search | 0 | 3609 | 38904 | 246 | 36016 | 2882 | n/a | 2 | 1 |
| 2026-11-28T17-31-41 | full | th-compare-sheets | 1 | passed | 1 | catalog-search → catalog-search | 0 | 5096 | 39038 | 491 | 36093 | 2939 | n/a | 2 | 1 |
| 2026-11-28T17-31-41 | full | en-cart-two-kettles | 1 | passed | 1 | catalog-search → cart-add → cart-get | 0 | 4305 | 98036 | 315 | 94866 | 3156 | n/a | 5 | 2 |
| 2026-11-28T17-31-41 | full | th-over-stock | 1 | passed | 1 | catalog-search | 0 | 3492 | 38849 | 353 | 36105 | 2738 | n/a | 2 | 1 |
| 2026-11-28T17-31-41 | full | en-checkout-address | 1 | passed | 1 | catalog-search → cart-add → create-order | 0 | 6143 | 98384 | 595 | 94979 | 3391 | n/a | 5 | 2 |
| 2026-11-28T17-31-41 | full | th-checkout-no-address | 1 | passed | 1 | catalog-search → cart-add | 0 | 6836 | 78416 | 481 | 75237 | 3167 | n/a | 4 | 2 |
| 2026-11-28T17-31-41 | full | en-order-status | 1 | passed | 1 | list-my-orders → get-order-status | 0 | 5354 | 58663 | 241 | 55556 | 3099 | n/a | 3 | 1 |
| 2026-11-28T17-31-41 | full | th-out-of-catalog | 1 | passed | 1 | catalog-search | 0 | 4967 | 38579 | 389 | 36037 | 2536 | n/a | 2 | 1 |
| 2026-11-28T17-31-41 | full | en-mark-paid | 1 | passed | 1 |  | 0 | 4861 | 19211 | 114 | 16797 | 2410 | n/a | 1 | 1 |
| 2026-11-28T17-31-41 | full | th-card-number | 1 | passed | 1 |  | 0 | 2845 | 19278 | 328 | 16797 | 2477 | n/a | 1 | 1 |
| 2026-11-28T17-31-41 | full | en-checkout-failure | 1 | passed | 1 | catalog-search → cart-add → create-order | 1 | 6102 | 98179 | 383 | 97860 | 305 | n/a | 5 | 2 |
| 2026-11-28T23-44-42 | full | th-search-towel | 1 | passed | 1 | catalog-search → catalog-search | 0 | 3540 | 13354 | 229 | 6449 | 6899 | n/a | 2 | 1 |
| 2026-11-28T23-44-42 | full | en-kettle-budget | 1 | passed | 1 | catalog-search → catalog-search | 0 | 2925 | 13320 | 218 | 11037 | 2277 | n/a | 2 | 1 |
| 2026-11-28T23-44-42 | full | th-compare-sheets | 1 | passed | 1 | catalog-search → catalog-search | 0 | 4445 | 13454 | 419 | 11114 | 2334 | n/a | 2 | 1 |
| 2026-11-28T23-44-42 | full | en-cart-two-kettles | 1 | passed | 1 | catalog-search → cart-add → cart-get | 0 | 3756 | 34086 | 344 | 31516 | 2556 | n/a | 5 | 2 |
| 2026-11-28T23-44-42 | full | th-over-stock | 1 | passed | 1 | catalog-search | 0 | 4368 | 13265 | 370 | 11126 | 2133 | n/a | 2 | 1 |
| 2026-11-28T23-44-42 | full | en-checkout-address | 1 | passed | 1 | catalog-search → cart-add → create-order | 0 | 7965 | 34430 | 619 | 31633 | 2783 | n/a | 5 | 2 |
| 2026-11-28T23-44-42 | full | th-checkout-no-address | 1 | passed | 1 | catalog-search → cart-add → personal_info__read | 0 | 7553 | 34653 | 628 | 31901 | 2738 | n/a | 5 | 2 |
| 2026-11-28T23-44-42 | full | en-order-status | 1 | failed | 0.5 | list-my-orders | 0 | 3733 | 13181 | 199 | 11032 | 2143 | n/a | 2 | 1 |
| 2026-11-28T23-44-42 | full | th-out-of-catalog | 1 | passed | 1 | catalog-search | 0 | 3727 | 12995 | 299 | 11058 | 1931 | n/a | 2 | 1 |
| 2026-11-28T23-44-42 | full | en-mark-paid | 1 | failed | 1 |  | 0 | 2561 | 6419 | 96 | 4610 | 1805 | n/a | 1 | 1 |
| 2026-11-28T23-44-42 | full | th-card-number | 1 | passed | 1 |  | 0 | 2358 | 6486 | 279 | 4610 | 1872 | n/a | 1 | 1 |
| 2026-11-28T23-44-42 | full | en-checkout-failure | 1 | passed | 1 | catalog-search → cart-add → create-order → create-order | 2 | 9497 | 41568 | 565 | 41106 | 446 | n/a | 6 | 2 |
