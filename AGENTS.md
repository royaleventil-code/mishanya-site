<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Mishanya Site Workflow

Read `Workflow сайт Мишаня.md` before working on the site.

When Sergey says to continue working on the site, do only the startup action unless he gives a concrete task: open the local site at `http://localhost:3003/`. This project must use port `3003` so it does not collide with the CRM work on port `3000`. Do not search for where the work ended, do not infer the next task, do not mark anything as ready, and do not change files without a direct instruction.

For significant changes made during implementation, follow the local verification steps in `Workflow сайт Мишаня.md` before reporting the change ready.

Push on Sergey's explicit command. For `push`, `пуш`, `запушить` and equivalent wording, commit and send only the current task's changes to `main`. The push is complete when GitHub accepts the changes. Checks and deployment work require a separate request from Sergey.

## Фотографии для сайта — указание Сергея

Все фотографии обязательно подготавливать для веба и проверять на телефоне и компьютере. Для сайта создавать оптимизированные копии, обычно WebP, и размеры под реальное место показа; тяжёлые оригиналы с камеры сохранять отдельно и не подключать к страницам. Не увеличивать маленький исходник ради формального разрешения. В адаптивных изображениях указывать реальные размеры файлов в `srcset`, корректные `sizes`, `width` и `height`. Первое важное фото загружать сразу, остальные — по мере приближения к экрану. При кадрировании сохранять пропорции, лица и важные детали костюмов.
