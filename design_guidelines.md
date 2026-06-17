{
  "product": {
    "name": "EduSphere ERP (white-label)",
    "design_personality": {
      "keywords": [
        "Modern enterprise",
        "Minimal but information-dense",
        "Calm + trustworthy",
        "Linear-grade craft",
        "Notion-clean navigation",
        "Stripe-like KPI clarity",
        "Judicious glassmorphism",
        "Keyboard-first workflows"
      ],
      "north_star": "A multi-tenant school operating system that feels premium and fast: dense tables, clear hierarchy, subtle delight—never decorative noise.",
      "white_label_rules": [
        "No platform branding anywhere.",
        "Tenant logo + tenant primary color must be runtime-themable via CSS variables.",
        "Never hardcode brand colors in components; always reference tokens (CSS vars / Tailwind semantic classes)."
      ]
    }
  },
  "typography": {
    "google_fonts": {
      "heading": {
        "family": "Space Grotesk",
        "weights": ["500", "600", "700"],
        "usage": "App headings, KPI numbers, page titles"
      },
      "body": {
        "family": "IBM Plex Sans",
        "weights": ["400", "500", "600"],
        "usage": "Tables, forms, long reading, UI labels"
      },
      "mono": {
        "family": "IBM Plex Mono",
        "weights": ["400", "500"],
        "usage": "IDs, invoice numbers, QR payload previews, audit logs"
      },
      "implementation_note_js": "In CRA React (.js), load fonts in public/index.html via <link href=\"https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap\" rel=\"stylesheet\" /> and set font-family in index.css tokens."
    },
    "text_size_hierarchy": {
      "h1": "text-4xl sm:text-5xl lg:text-6xl",
      "h2": "text-base md:text-lg",
      "body": "text-sm md:text-base",
      "small": "text-xs text-muted-foreground",
      "kpi_number": "text-2xl md:text-3xl tracking-tight",
      "table": {
        "header": "text-xs font-medium uppercase tracking-wide",
        "cell": "text-sm"
      }
    },
    "type_rules": [
      "Prefer sentence case for headings; reserve ALL CAPS only for table headers and tiny labels.",
      "Use tabular-nums for KPI numbers and finance amounts (Tailwind: tabular-nums).",
      "Avoid overly large headings inside the app shell; density matters for 8-hour/day usage."
    ]
  },
  "color_system": {
    "strategy": {
      "base": "Warm paper neutrals for light mode; charcoal blue-gray for dark mode.",
      "primary": "Ocean teal (tenant-themable).",
      "secondary": "Sand/linen neutrals for subtle highlights.",
      "accent": "Mist blue for charts and secondary emphasis.",
      "status": "Toned enterprise status colors (not neon).",
      "charts": "Use 5 semantic chart tokens; keep saturation moderate for dark mode."
    },
    "tokens_css": {
      "drop_in_location": "/app/frontend/src/index.css @layer base :root and .dark",
      "note": "These override the current shadcn defaults. Keep HSL format to match existing Tailwind/shadcn token usage.",
      "light": {
        "--background": "36 33% 96%",
        "--foreground": "222 22% 12%",
        "--card": "0 0% 100%",
        "--card-foreground": "222 22% 12%",
        "--popover": "0 0% 100%",
        "--popover-foreground": "222 22% 12%",
        "--primary": "188 72% 38%",
        "--primary-foreground": "0 0% 100%",
        "--secondary": "34 28% 90%",
        "--secondary-foreground": "222 22% 12%",
        "--muted": "36 18% 92%",
        "--muted-foreground": "222 10% 42%",
        "--accent": "205 35% 88%",
        "--accent-foreground": "222 22% 12%",
        "--destructive": "0 72% 52%",
        "--destructive-foreground": "0 0% 100%",
        "--border": "30 16% 84%",
        "--input": "30 16% 84%",
        "--ring": "188 72% 38%",
        "--radius": "0.75rem",
        "--chart-1": "188 72% 38%",
        "--chart-2": "205 55% 45%",
        "--chart-3": "34 55% 55%",
        "--chart-4": "160 45% 38%",
        "--chart-5": "12 70% 55%",
        "--sidebar": "0 0% 100%",
        "--sidebar-foreground": "222 22% 12%",
        "--sidebar-border": "30 16% 84%",
        "--topbar": "0 0% 100%",
        "--topbar-foreground": "222 22% 12%",
        "--glass": "0 0% 100% / 0.65",
        "--glass-border": "222 12% 20% / 0.10",
        "--shadow-color": "222 22% 12% / 0.08",
        "--focus": "188 72% 38%"
      },
      "dark": {
        "--background": "222 28% 7%",
        "--foreground": "210 25% 96%",
        "--card": "222 24% 10%",
        "--card-foreground": "210 25% 96%",
        "--popover": "222 24% 10%",
        "--popover-foreground": "210 25% 96%",
        "--primary": "188 85% 52%",
        "--primary-foreground": "222 28% 7%",
        "--secondary": "222 18% 16%",
        "--secondary-foreground": "210 25% 96%",
        "--muted": "222 18% 16%",
        "--muted-foreground": "215 14% 70%",
        "--accent": "215 22% 18%",
        "--accent-foreground": "210 25% 96%",
        "--destructive": "0 62% 40%",
        "--destructive-foreground": "210 25% 96%",
        "--border": "222 18% 18%",
        "--input": "222 18% 18%",
        "--ring": "188 85% 52%",
        "--chart-1": "188 85% 52%",
        "--chart-2": "205 70% 55%",
        "--chart-3": "34 65% 60%",
        "--chart-4": "160 55% 45%",
        "--chart-5": "12 75% 60%",
        "--sidebar": "222 24% 10%",
        "--sidebar-foreground": "210 25% 96%",
        "--sidebar-border": "222 18% 18%",
        "--topbar": "222 24% 10%",
        "--topbar-foreground": "210 25% 96%",
        "--glass": "222 24% 10% / 0.55",
        "--glass-border": "210 25% 96% / 0.10",
        "--shadow-color": "0 0% 0% / 0.35",
        "--focus": "188 85% 52%"
      },
      "tenant_theming": {
        "required_vars": [
          "--tenant-primary (HSL triplet)",
          "--tenant-primary-foreground",
          "--tenant-ring"
        ],
        "mapping": [
          "Map --primary to var(--tenant-primary, <default primary>)",
          "Map --ring to var(--tenant-ring, --primary)",
          "Use tenant logo in topbar + login"
        ],
        "runtime_update_js": "On tenant switch/login, set document.documentElement.style.setProperty('--tenant-primary', '188 72% 38%') etc. Persist in localStorage per tenant_id."
      }
    },
    "gradient_policy": {
      "allowed": [
        "Only for section backgrounds / decorative overlays",
        "Hero/login header panel background",
        "Large empty-state illustration backplates"
      ],
      "forbidden": [
        "No dark/saturated gradients (purple/pink etc)",
        "No gradients on text-heavy reading areas",
        "No gradients on small UI elements (<100px)",
        "No stacked gradients in same viewport",
        "No gradients covering >20% viewport"
      ],
      "recommended_gradients": {
        "light_hero_bg": "radial-gradient(900px circle at 10% 10%, hsla(188,72%,38%,0.14), transparent 55%), radial-gradient(700px circle at 90% 20%, hsla(205,55%,45%,0.10), transparent 60%)",
        "dark_hero_bg": "radial-gradient(900px circle at 10% 10%, hsla(188,85%,52%,0.12), transparent 55%), radial-gradient(700px circle at 90% 20%, hsla(205,70%,55%,0.10), transparent 60%)"
      }
    }
  },
  "spacing_radius_shadows": {
    "spacing": {
      "principle": "Use 2–3x more whitespace than default admin templates; keep tables compact but give controls breathing room.",
      "page_padding": "px-4 sm:px-6 lg:px-8 py-5",
      "section_gap": "space-y-6",
      "card_padding": "p-4 sm:p-5",
      "form_gap": "space-y-4",
      "table_density": {
        "row_height": "h-10 (compact) / h-12 (comfortable)",
        "cell_padding": "px-3 py-2"
      }
    },
    "radius": {
      "global": "--radius: 12px (0.75rem)",
      "usage": {
        "cards": "rounded-xl",
        "inputs": "rounded-md",
        "chips_badges": "rounded-full",
        "dialogs": "rounded-2xl"
      }
    },
    "shadows": {
      "principle": "Soft, layered shadows; avoid heavy drop shadows in data-dense areas.",
      "tokens": {
        "shadow_sm": "0 1px 2px hsl(var(--shadow-color))",
        "shadow_md": "0 10px 30px -12px hsl(var(--shadow-color))",
        "shadow_glass": "0 12px 40px -18px hsl(var(--shadow-color))"
      }
    },
    "noise_texture": {
      "usage": "Apply subtle noise only on hero/login background and glass surfaces to avoid banding.",
      "css_snippet": ".noise::before{content:'';position:absolute;inset:0;background-image:url('data:image/svg+xml;utf8,<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"120\" height=\"120\"><filter id=\"n\"><feTurbulence type=\"fractalNoise\" baseFrequency=\"0.9\" numOctaves=\"3\" stitchTiles=\"stitch\"/></filter><rect width=\"120\" height=\"120\" filter=\"url(%23n)\" opacity=\"0.06\"/></svg>');mix-blend-mode:overlay;pointer-events:none;border-radius:inherit;}",
      "tailwind_usage": "relative overflow-hidden noise"
    }
  },
  "layout_grid": {
    "app_shell": {
      "structure": "Sidebar (collapsible) + Topbar + Content",
      "max_width": "Do not center the entire app; content area can use max-w-[1400px] for readability on ultra-wide screens.",
      "content_wrapper_classes": "w-full px-4 sm:px-6 lg:px-8 py-5 max-w-[1400px]"
    },
    "dashboard": {
      "grid": "Mobile: 1 col; md: 12-col grid",
      "recommended": [
        "KPI row: col-span-12 (grid of 2 on mobile, 4 on lg)",
        "Main table: col-span-12 lg:col-span-8",
        "Right rail (alerts/AI): col-span-12 lg:col-span-4"
      ]
    }
  },
  "motion_grammar": {
    "principles": [
      "Fast, subtle, purposeful. No heavy hero animations inside authenticated pages.",
      "Prefer opacity + translateY micro-entrances; avoid scaling large containers.",
      "Respect prefers-reduced-motion."
    ],
    "durations": {
      "micro": "120–160ms",
      "standard": "180–240ms",
      "panel": "260–320ms"
    },
    "easing": {
      "standard": "cubic-bezier(0.2, 0.8, 0.2, 1)",
      "emphasized": "cubic-bezier(0.16, 1, 0.3, 1)"
    },
    "framer_motion_patterns_js": {
      "page_enter": "initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} transition={{duration:0.22,ease:[0.2,0.8,0.2,1]}}",
      "card_hover": "whileHover={{y:-2}} transition={{duration:0.16}}",
      "reduced_motion": "Use useReducedMotion() to disable translate animations."
    },
    "micro_interactions": [
      "Buttons: hover background shift + subtle shadow increase; active scale 0.98.",
      "Table rows: hover highlight + left accent bar for selected.",
      "Sidebar collapse: width transition only (no transform).",
      "AI chatbot FAB: gentle pulse only when there are unread suggestions (respect reduced motion)."
    ]
  },
  "components": {
    "component_path": {
      "shadcn_primary": "/app/frontend/src/components/ui",
      "use_these": {
        "navigation": ["sheet.jsx", "navigation-menu.jsx", "breadcrumb.jsx", "dropdown-menu.jsx", "command.jsx"],
        "layout": ["card.jsx", "separator.jsx", "scroll-area.jsx", "resizable.jsx"],
        "forms": ["form.jsx", "input.jsx", "textarea.jsx", "select.jsx", "checkbox.jsx", "radio-group.jsx", "switch.jsx", "calendar.jsx"],
        "feedback": ["sonner.jsx", "alert.jsx", "alert-dialog.jsx", "tooltip.jsx", "hover-card.jsx", "skeleton.jsx"],
        "data_display": ["table.jsx", "badge.jsx", "tabs.jsx", "pagination.jsx", "progress.jsx"],
        "overlays": ["dialog.jsx", "popover.jsx", "drawer.jsx", "context-menu.jsx"]
      }
    },
    "patterns": {
      "sidebar": {
        "style": "Glassmorphism only on sidebar background (not on nav items).",
        "classes": {
          "container": "bg-[hsl(var(--glass))] backdrop-blur-xl border-r border-[hsl(var(--glass-border))]",
          "nav_item": "rounded-lg px-3 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--focus))]",
          "nav_item_active": "bg-accent text-foreground shadow-sm",
          "coming_soon_tag": "ml-auto text-[10px] uppercase tracking-wide text-muted-foreground border border-border rounded-full px-2 py-0.5"
        },
        "behavior": [
          "Collapsible: icon-only rail at ~72px.",
          "Group modules by domain: Core, Academics, Finance, Communication, Admin.",
          "Disabled modules visible with 'Coming next iteration' tag and disabled cursor."
        ],
        "testids": {
          "sidebar": "app-shell-sidebar",
          "collapse_button": "sidebar-collapse-button",
          "nav_item": "sidebar-nav-item-<route>"
        }
      },
      "topbar": {
        "style": "Thin glass topbar with search + tenant switcher + theme toggle + user menu.",
        "classes": {
          "container": "sticky top-0 z-40 bg-[hsl(var(--glass))] backdrop-blur-xl border-b border-[hsl(var(--glass-border))]",
          "search": "w-full md:w-[420px]",
          "icon_button": "h-9 w-9 rounded-lg hover:bg-accent/60"
        },
        "elements": [
          "Tenant switcher (DropdownMenu + searchable Command)",
          "Global search (Command palette style)",
          "Theme toggle (Switch or icon button)",
          "Notifications (future)",
          "User menu (Avatar + DropdownMenu)"
        ],
        "testids": {
          "topbar": "app-shell-topbar",
          "tenant_switcher": "tenant-switcher",
          "theme_toggle": "theme-toggle",
          "user_menu": "user-menu",
          "global_search": "global-search"
        }
      },
      "kpi_card": {
        "style": "Stripe-like KPI cards: compact, clear label, big number, tiny delta.",
        "use": ["card.jsx", "badge.jsx"],
        "classes": {
          "card": "rounded-xl border bg-card/90 shadow-[var(--shadow_sm)]",
          "label": "text-xs text-muted-foreground",
          "value": "text-2xl md:text-3xl font-semibold tracking-tight tabular-nums",
          "delta": "text-xs",
          "sparkline_slot": "h-10"
        },
        "testids": {
          "kpi_card": "kpi-card-<metric>"
        }
      },
      "ai_insight_card": {
        "style": "Glass accent card (allowed) with subtle noise; used only in right rail and /ai page.",
        "classes": {
          "card": "relative overflow-hidden rounded-xl border border-[hsl(var(--glass-border))] bg-[hsl(var(--glass))] backdrop-blur-xl shadow-[var(--shadow_glass)]",
          "title": "text-sm font-semibold",
          "body": "text-sm text-muted-foreground",
          "cta": "mt-3"
        },
        "behavior": [
          "Show confidence badge + 'Why?' expandable accordion.",
          "Provide one-click actions: 'Draft announcement', 'Message parents', 'Generate report'."
        ],
        "testids": {
          "ai_insight_card": "ai-insight-card-<id>",
          "ai_insight_action": "ai-insight-action-<action>"
        }
      },
      "data_table": {
        "style": "Reusable dense table with sticky header, filter chip bar, bulk actions, pagination.",
        "use": ["table.jsx", "badge.jsx", "dropdown-menu.jsx", "pagination.jsx", "checkbox.jsx", "input.jsx"],
        "classes": {
          "wrapper": "rounded-xl border bg-card",
          "header_row": "sticky top-0 bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80",
          "row": "hover:bg-accent/40",
          "cell": "px-3 py-2 text-sm",
          "header_cell": "px-3 py-2 text-xs font-medium uppercase tracking-wide text-muted-foreground",
          "selected_row": "bg-accent/60"
        },
        "behavior": [
          "Keyboard: arrow navigation optional; at minimum, tab order must be logical.",
          "Row click opens detail (except when selecting checkbox).",
          "Inline status badges for Active/Inactive, Paid/Unpaid, Present/Absent.",
          "Filter chips appear above table; each chip removable."
        ],
        "testids": {
          "table": "data-table",
          "table_search": "data-table-search-input",
          "table_filter_chip": "data-table-filter-chip-<name>",
          "table_row": "data-table-row-<id>",
          "table_bulk_action": "data-table-bulk-action-<action>",
          "table_pagination": "data-table-pagination"
        }
      },
      "forms": {
        "style": "Consistent RHF+Zod forms with clear errors and helper text.",
        "use": ["form.jsx", "input.jsx", "select.jsx", "textarea.jsx", "calendar.jsx", "popover.jsx"],
        "rules": [
          "Labels always visible (no placeholder-only forms).",
          "Errors: red text + ring-destructive on input.",
          "Use description text for complex fields (guardian, documents).",
          "Prefer inline sections over multi-step modals."
        ],
        "classes": {
          "field": "space-y-2",
          "label": "text-sm font-medium",
          "help": "text-xs text-muted-foreground",
          "error": "text-xs text-destructive",
          "input": "h-10",
          "section_card": "rounded-xl border bg-card p-4 sm:p-5"
        },
        "testids": {
          "form_submit": "form-submit-button",
          "form_cancel": "form-cancel-button",
          "input": "form-input-<field>",
          "error": "form-error-<field>"
        }
      },
      "attendance_grid": {
        "style": "Fast marking grid: one row per student, sticky name column, P/A/L toggle group.",
        "use": ["table.jsx", "toggle-group.jsx", "badge.jsx", "checkbox.jsx", "select.jsx"],
        "layout": [
          "Sticky left column for student name + roll no.",
          "Sticky top header for date + class/section selectors.",
          "Bulk actions: Mark all Present, Clear, Copy previous day."
        ],
        "interaction": [
          "Single-key shortcuts: P/A/L when row focused.",
          "Row hover shows quick actions.",
          "Autosave with sonner toast 'Saved'."
        ],
        "classes": {
          "sticky_left": "sticky left-0 bg-card",
          "toggle": "data-[state=on]:bg-primary data-[state=on]:text-primary-foreground",
          "late": "data-[state=on]:bg-amber-500 data-[state=on]:text-white"
        },
        "testids": {
          "attendance_grid": "attendance-grid",
          "bulk_present": "attendance-bulk-present",
          "bulk_clear": "attendance-bulk-clear",
          "row": "attendance-row-<studentId>",
          "toggle": "attendance-toggle-<studentId>"
        }
      },
      "marks_entry_matrix": {
        "style": "Spreadsheet-like matrix: students × subjects with inline validation.",
        "use": ["table.jsx", "input.jsx", "badge.jsx", "tooltip.jsx"],
        "layout": [
          "Sticky top header for subjects.",
          "Sticky left column for student.",
          "Cells are inputs with fixed width (w-20) and tabular-nums.",
          "Invalid marks show ring-destructive + tooltip error."
        ],
        "behavior": [
          "Arrow keys move between cells (optional enhancement).",
          "Paste support: allow pasting a column/row from clipboard.",
          "Autosave per row with subtle status dot."
        ],
        "classes": {
          "cell_input": "h-9 w-20 text-center tabular-nums",
          "cell_focus": "focus-visible:ring-2 focus-visible:ring-[hsl(var(--focus))]",
          "sticky": "bg-card"
        },
        "testids": {
          "marks_matrix": "marks-entry-matrix",
          "cell": "marks-cell-<studentId>-<subjectId>",
          "save": "marks-save-button"
        }
      },
      "invoice_detail": {
        "style": "Stripe-like invoice detail: summary card + line items table + pay CTA.",
        "use": ["card.jsx", "table.jsx", "badge.jsx", "button.jsx", "separator.jsx"],
        "classes": {
          "amount": "text-3xl font-semibold tabular-nums",
          "pay_button": "h-11 rounded-xl"
        },
        "testids": {
          "pay_now": "invoice-pay-now-button",
          "invoice_status": "invoice-status",
          "invoice_amount": "invoice-amount"
        }
      },
      "status_badges": {
        "use": ["badge.jsx"],
        "variants": {
          "success": "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20",
          "warning": "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/20",
          "danger": "bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/20",
          "info": "bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/20",
          "neutral": "bg-muted text-muted-foreground border border-border"
        },
        "testids": {
          "badge": "status-badge-<type>"
        }
      },
      "empty_states": {
        "style": "Notion-clean empty states with one illustration backplate + clear CTA.",
        "rules": [
          "One sentence explaining why it's empty.",
          "Primary CTA + secondary link.",
          "Optional: show example row skeleton."
        ],
        "testids": {
          "empty_state": "empty-state",
          "empty_cta": "empty-state-cta"
        }
      },
      "login_page": {
        "goal": "Enterprise + delightful without marketing fluff.",
        "layout": [
          "Split layout on desktop: left brand panel (subtle gradient + noise + school photo), right login card.",
          "Mobile: stacked; login card first.",
          "Role selector optional (or inferred after login)."
        ],
        "glass_usage": "Login card can be slightly glassy on top of background; keep form fields solid for readability.",
        "classes": {
          "page": "min-h-screen bg-background",
          "left_panel": "hidden lg:block lg:w-1/2 relative overflow-hidden",
          "right_panel": "w-full lg:w-1/2 flex items-center justify-center px-4 sm:px-6",
          "login_card": "w-full max-w-md rounded-2xl border bg-card/85 backdrop-blur-xl shadow-[var(--shadow_md)]"
        },
        "testids": {
          "login_email": "login-email-input",
          "login_password": "login-password-input",
          "login_submit": "login-submit-button",
          "login_tenant": "login-tenant-input"
        }
      }
    }
  },
  "libraries": {
    "required": [
      {
        "name": "framer-motion",
        "usage": "Page transitions, subtle card hover, sidebar collapse",
        "note": "Keep motion minimal in authenticated pages."
      },
      {
        "name": "recharts",
        "usage": "KPI sparklines, attendance trends, fee collection charts",
        "note": "Use semantic chart tokens (--chart-1..5)."
      }
    ],
    "optional_enhancements": [
      {
        "name": "@tanstack/react-table",
        "usage": "Advanced table sorting/filtering/selection",
        "note": "If already present, standardize table patterns around it."
      }
    ],
    "install_commands": {
      "note": "Run in /app/frontend",
      "commands": [
        "npm i framer-motion recharts",
        "npm i @tanstack/react-table"
      ]
    }
  },
  "image_urls": {
    "login_left_panel_background": [
      {
        "url": "https://images.unsplash.com/photo-1763098844157-d0fffcc966a1?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NTYxODh8MHwxfHNlYXJjaHwzfHxtb2Rlcm4lMjBjbGFzc3Jvb20lMjBzdHVkZW50cyUyMGxhcHRvcCUyMG1pbmltYWx8ZW58MHx8fHwxNzgxNjczOTIxfDA&ixlib=rb-4.1.0&q=85",
        "description": "Warm sunlight classroom photo; blur + darken slightly for left login panel"
      },
      {
        "url": "https://images.unsplash.com/photo-1643386581833-6ca5e552255c?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NTYxODh8MHwxfHNlYXJjaHwxfHxtb2Rlcm4lMjBjbGFzc3Jvb20lMjBzdHVkZW50cyUyMGxhcHRvcCUyMG1pbmltYWx8ZW58MHx8fHwxNzgxNjczOTIxfDA&ixlib=rb-4.1.0&q=85",
        "description": "Minimal classroom wide shot; good for subtle enterprise mood"
      }
    ],
    "decorative_teal_noise_backgrounds": [
      {
        "url": "https://images.unsplash.com/photo-1707209856577-eeea3627f8bf?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzR8MHwxfHNlYXJjaHwyfHxtb2Rlcm4lMjBzY2hvb2wlMjBhZG1pbmlzdHJhdGlvbiUyMGRhc2hib2FyZCUyMGFic3RyYWN0JTIwdGVhbCUyMGdyYWluJTIwYmFja2dyb3VuZHxlbnwwfHx8Ymx1ZXwxNzgxNjczOTEyfDA&ixlib=rb-4.1.0&q=85",
        "description": "Soft teal blur background; use as decorative overlay in login/empty states"
      },
      {
        "url": "https://images.unsplash.com/photo-1554316224-0ed275ff54ea?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzR8MHwxfHNlYXJjaHwxfHxtb2Rlcm4lMjBzY2hvb2wlMjBhZG1pbmlzdHJhdGlvbiUyMGRhc2hib2FyZCUyMGFic3RyYWN0JTIwdGVhbCUyMGdyYWluJTIwYmFja2dyb3VuZHxlbnwwfHx8Ymx1ZXwxNzgxNjczOTEyfDA&ixlib=rb-4.1.0&q=85",
        "description": "Teal wall texture; use for subtle section backplates"
      }
    ]
  },
  "instructions_to_main_agent": {
    "global": [
      "Replace CRA default App.css styles; do NOT center the app container.",
      "Update /src/index.css tokens with the provided HSL values and add --sidebar/--topbar/--glass tokens.",
      "Implement tenant theming by setting CSS vars at runtime after login/tenant switch.",
      "Use shadcn/ui components from /src/components/ui only (no raw HTML dropdowns/calendars/toasts).",
      "Use sonner for toasts (already in /src/components/ui/sonner.jsx).",
      "All interactive and key informational elements MUST include data-testid in kebab-case.",
      "Tables are core: build a reusable DataTable wrapper with density toggle (compact/comfortable), sticky header, selection, filter chips, pagination.",
      "Glassmorphism is limited to: topbar, sidebar background, AI insight cards, login card. Avoid glass on dense tables and forms."
    ],
    "page_specific": {
      "dashboard": [
        "Use 12-col grid; KPI row + main table + right rail AI/alerts.",
        "Add Recharts sparklines in KPI cards (tiny, muted)."
      ],
      "attendance": [
        "Build attendance marking grid with ToggleGroup for P/A/L and bulk actions.",
        "Autosave with subtle toast; show last saved timestamp."
      ],
      "exams_marks": [
        "Build marks-entry matrix with sticky headers and fixed-width numeric inputs.",
        "Inline validation + tooltip errors; avoid modals."
      ],
      "fees": [
        "Invoice list uses status badges + outstanding amount emphasis.",
        "Invoice detail uses summary card + line items table + Pay Now CTA."
      ],
      "ai": [
        "Provide floating chatbot FAB + dedicated /ai page.",
        "AI insight cards use glass style; include 'Why?' accordion and action buttons."
      ],
      "settings_branding": [
        "Branding page must allow uploading logo + picking primary color; update CSS vars live.",
        "Show preview of sidebar/topbar with new theme."
      ]
    },
    "accessibility": [
      "WCAG AA contrast: ensure muted text still readable on warm background.",
      "Visible focus rings using --focus token.",
      "Respect prefers-reduced-motion.",
      "Do not rely on color alone for statuses; pair with label/icon."
    ]
  },
  "general_ui_ux_design_guidelines_appendix": "<General UI UX Design Guidelines>\n    - You must **not** apply universal transition. Eg: `transition: all`. This results in breaking transforms. Always add transitions for specific interactive elements like button, input excluding transforms\n    - You must **not** center align the app container, ie do not add `.App { text-align: center; }` in the css file. This disrupts the human natural reading flow of text\n   - NEVER: use AI assistant Emoji characters like`🤖🧠💭💡🔮🎯📚🎭🎬🎪🎉🎊🎁🎀🎂🍰🎈🎨🎰💰💵💳🏦💎🪙💸🤑📊📈📉💹🔢🏆🥇 etc for icons. Always use **FontAwesome cdn** or **lucid-react** library already installed in the package.json\n\n **GRADIENT RESTRICTION RULE**\nNEVER use dark/saturated gradient combos (e.g., purple/pink) on any UI element.  Prohibited gradients: blue-500 to purple 600, purple 500 to pink-500, green-500 to blue-500, red to pink etc\nNEVER use dark gradients for logo, testimonial, footer etc\nNEVER let gradients cover more than 20% of the viewport.\nNEVER apply gradients to text-heavy content or reading areas.\nNEVER use gradients on small UI elements (<100px width).\nNEVER stack multiple gradient layers in the same viewport.\n\n**ENFORCEMENT RULE:**\n    • Id gradient area exceeds 20% of viewport OR affects readability, **THEN** use solid colors\n\n**How and where to use:**\n   • Section backgrounds (not content backgrounds)\n   • Hero section header content. Eg: dark to light to dark color\n   • Decorative overlays and accent elements only\n   • Hero section with 2-3 mild color\n   • Gradients creation can be done for any angle say horizontal, vertical or diagonal\n\n- For AI chat, voice application, **do not use purple color. Use color like light green, ocean blue, peach orange etc**\n\n</Font Guidelines>\n\n- Every interaction needs micro-animations - hover states, transitions, parallax effects, and entrance animations. Static = dead. \n   \n- Use 2-3x more spacing than feels comfortable. Cramped designs look cheap.\n\n- Subtle grain textures, noise overlays, custom cursors, selection states, and loading animations: separates good from extraordinary.\n   \n- Before generating UI, infer the visual style from the problem statement (palette, contrast, mood, motion) and immediately instantiate it by setting global design tokens (primary, secondary/accent, background, foreground, ring, state colors), rather than relying on any library defaults. Don't make the background dark as a default step, always understand problem first and define colors accordingly\n    Eg: - if it implies playful/energetic, choose a colorful scheme\n           - if it implies monochrome/minimal, choose a black–white/neutral scheme\n\n**Component Reuse:**\n\t- Prioritize using pre-existing components from src/components/ui when applicable\n\t- Create new components that match the style and conventions of existing components when needed\n\t- Examine existing components to understand the project's component patterns before creating new ones\n\n**IMPORTANT**: Do not use HTML based component like dropdown, calendar, toast etc. You **MUST** always use `/app/frontend/src/components/ui/ ` only as a primary components as these are modern and stylish component\n\n**Best Practices:**\n\t- Use Shadcn/UI as the primary component library for consistency and accessibility\n\t- Import path: ./components/[component-name]\n\n**Export Conventions:**\n\t- Components MUST use named exports (export const ComponentName = ...)\n\t- Pages MUST use default exports (export default function PageName() {...})\n\n**Toasts:**\n  - Use `sonner` for toasts\"\n  - Sonner component are located in `/app/src/components/ui/sonner.tsx`\n\nUse 2–4 color gradients, subtle textures/noise overlays, or CSS-based noise to avoid flat visuals.\n</General UI UX Design Guidelines>"
}
