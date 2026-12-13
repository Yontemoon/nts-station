import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { createFileRoute, redirect } from '@tanstack/react-router'
import { Heart, Plus } from 'lucide-react'
import { Avatar, AvatarGroup } from '@renderer/components/ui/avatar'
import { Badge } from '@renderer/components/ui/badge'
import { Button } from '@renderer/components/ui/button'
import { Card, CardActions, CardTitle } from '@renderer/components/ui/card'
import { Countdown } from '@renderer/components/ui/countdown'
import { Dropdown, DropdownHeader } from '@renderer/components/ui/dropdown'
import { Fab } from '@renderer/components/ui/fab'
import { Fieldset, FieldsetLabel, FieldsetLegend } from '@renderer/components/ui/fieldset'
import { Input } from '@renderer/components/ui/input'
import { Label } from '@renderer/components/ui/label'
import { List, ListHeader, ListRow } from '@renderer/components/ui/list'
import { Loader } from '@renderer/components/ui/loader'
import { Modal } from '@renderer/components/ui/modal'
import { Progress } from '@renderer/components/ui/progress'
import { Range } from '@renderer/components/ui/range'
import { Toast, ToastMessage } from '@renderer/components/ui/toast'
import { Tooltip } from '@renderer/components/ui/tooltip'
import { useToast } from '@renderer/stores/toast/toast'

// File-based routing always registers this route, so production builds bounce away from it.
export const Route = createFileRoute('/_authed/playground')({
  beforeLoad: () => {
    if (!import.meta.env.DEV) throw redirect({ to: '/' })
  },
  component: Playground
})

type Prop<C extends (props: never) => ReactNode, K extends keyof Parameters<C>[0]> = NonNullable<
  Parameters<C>[0][K]
>

const AVATAR_SIZES: Prop<typeof Avatar, 'size'>[] = ['xs', 'sm', 'md', 'lg']
const AVATAR_SHAPES: Prop<typeof Avatar, 'shape'>[] = ['circle', 'rounded', 'square']
const AVATAR_STATUSES: Prop<typeof Avatar, 'status'>[] = ['none', 'online', 'offline']
// Inline so the playground needs no network to show an image avatar.
const AVATAR_IMAGE =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#bd93f9"/><stop offset="1" stop-color="#ff79c6"/></linearGradient></defs><rect width="1" height="1" fill="url(#g)"/></svg>'
  )

const BADGE_VARIANTS: Prop<typeof Badge, 'variant'>[] = [
  'default',
  'neutral',
  'primary',
  'secondary',
  'accent',
  'info',
  'success',
  'warning',
  'error'
]
const BADGE_APPEARANCES: Prop<typeof Badge, 'appearance'>[] = [
  'default',
  'outline',
  'dash',
  'soft',
  'ghost'
]
const BADGE_SIZES: Prop<typeof Badge, 'size'>[] = ['xs', 'sm', 'md', 'lg', 'xl']

const BUTTON_VARIANTS: Prop<typeof Button, 'variant'>[] = [
  'default',
  'primary',
  'secondary',
  'accent',
  'neutral',
  'ghost',
  'link',
  'outline',
  'error'
]
const BUTTON_SIZES: Prop<typeof Button, 'size'>[] = ['xs', 'sm', 'md', 'lg']
const CARD_SIZES: Prop<typeof Card, 'size'>[] = ['xs', 'sm', 'md', 'lg']
const COUNTDOWN_DIGITS: Prop<typeof Countdown, 'digits'>[] = [1, 2, 3]
// The countdown has no size classes of its own; it follows the text size.
const COUNTDOWN_TEXT_SIZES = ['text-xl', 'text-3xl', 'text-5xl'] as const
const DROPDOWN_ALIGNS: Prop<typeof Dropdown, 'align'>[] = ['start', 'center', 'end']
const DROPDOWN_POSITIONS: Prop<typeof Dropdown, 'position'>[] = ['top', 'bottom', 'left', 'right']
const INPUT_VARIANTS: Prop<typeof Input, 'variant'>[] = [
  'default',
  'primary',
  'secondary',
  'accent',
  'neutral',
  'ghost',
  'error'
]
const INPUT_SIZES: Prop<typeof Input, 'size'>[] = ['xs', 'sm', 'md', 'lg']
const PROGRESS_VARIANTS: Prop<typeof Progress, 'variant'>[] = [
  'default',
  'neutral',
  'primary',
  'secondary',
  'accent',
  'info',
  'success',
  'warning',
  'error'
]
const RANGE_VARIANTS: Prop<typeof Range, 'variant'>[] = [
  'default',
  'primary',
  'secondary',
  'accent',
  'neutral',
  'error'
]
const RANGE_SIZES: Prop<typeof Range, 'size'>[] = ['xs', 'sm', 'md', 'lg']
const TOOLTIP_VARIANTS: Prop<typeof Tooltip, 'variant'>[] = [
  'default',
  'primary',
  'secondary',
  'accent',
  'neutral',
  'error'
]
const TOOLTIP_POSITIONS: Prop<typeof Tooltip, 'position'>[] = ['top', 'bottom', 'left', 'right']
const LOADER_SIZES: Prop<typeof Loader, 'size'>[] = ['xs', 'sm', 'md', 'lg', 'xl']
const LOADER_VARIANTS: Prop<typeof Loader, 'variant'>[] = [
  'default',
  'primary',
  'secondary',
  'accent',
  'neutral',
  'error'
]
const TOAST_HORIZONTAL: Prop<typeof Toast, 'horizontal'>[] = ['start', 'center', 'end']
const TOAST_VERTICAL: Prop<typeof Toast, 'vertical'>[] = ['top', 'middle', 'bottom']
const TOAST_VARIANTS: Prop<typeof ToastMessage, 'variant'>[] = [
  'default',
  'info',
  'success',
  'warning',
  'error'
]
const MODAL_POSITIONS: Prop<typeof Modal, 'position'>[] = [
  'top',
  'middle',
  'bottom',
  'start',
  'end'
]

function Playground() {
  const contentRef = useRef<HTMLDivElement>(null)

  return (
    <div className="flex gap-8 p-6">
      <PlaygroundNav contentRef={contentRef} />
      <div ref={contentRef} className="flex min-w-0 flex-1 flex-col gap-10">
        <header>
          <h1 className="text-2xl font-bold">UI playground</h1>
          <p className="text-sm opacity-70">
            Every component in components/ui, in each variant and size. Dev builds only.
          </p>
        </header>

        <Section title="Avatar">
          <Row label="size">
            {AVATAR_SIZES.map((s) => (
              <div key={s} className="flex flex-col items-center gap-1 text-xs">
                <Avatar src={AVATAR_IMAGE} size={s} />
                {s}
              </div>
            ))}
          </Row>
          <Row label="shape">
            {AVATAR_SHAPES.map((s) => (
              <div key={s} className="flex flex-col items-center gap-1 text-xs">
                <Avatar src={AVATAR_IMAGE} shape={s} />
                {s}
              </div>
            ))}
          </Row>
          <Row label="status">
            {AVATAR_STATUSES.map((s) => (
              <div key={s} className="flex flex-col items-center gap-1 text-xs">
                <Avatar src={AVATAR_IMAGE} status={s} />
                {s}
              </div>
            ))}
          </Row>
          <Row label="placeholder">
            {AVATAR_SIZES.map((s) => (
              <Avatar key={s} placeholder="AB" size={s} />
            ))}
          </Row>
          <Row label="group">
            <AvatarGroup>
              <Avatar src={AVATAR_IMAGE} size="sm" />
              <Avatar src={AVATAR_IMAGE} size="sm" />
              <Avatar placeholder="+3" size="sm" />
            </AvatarGroup>
          </Row>
        </Section>

        <Section title="Badge">
          <Row label="variant">
            {BADGE_VARIANTS.map((v) => (
              <Badge key={v} variant={v}>
                {v}
              </Badge>
            ))}
          </Row>
          {/* Every appearance against every colour, since the two combine. */}
          {BADGE_APPEARANCES.filter((a) => a !== 'default').map((a) => (
            <Row key={a} label={`appearance: ${a}`}>
              {BADGE_VARIANTS.map((v) => (
                <Badge key={v} variant={v} appearance={a}>
                  {v}
                </Badge>
              ))}
            </Row>
          ))}
          <Row label="size">
            {BADGE_SIZES.map((s) => (
              <Badge key={s} variant="primary" size={s}>
                {s}
              </Badge>
            ))}
          </Row>
          <Row label="with icon">
            <Badge variant="error" size="sm">
              LIVE
            </Badge>
            <Badge variant="success" appearance="soft">
              <Heart className="size-3" /> Favourite
            </Badge>
          </Row>
        </Section>

        <Section title="Button">
          <Row label="variant">
            {BUTTON_VARIANTS.map((v) => (
              <Button key={v} variant={v}>
                {v}
              </Button>
            ))}
          </Row>
          <Row label="size">
            {BUTTON_SIZES.map((s) => (
              <Button key={s} variant="primary" size={s}>
                {s}
              </Button>
            ))}
          </Row>
          <Row label="shape">
            <Button shape="circle" variant="primary" aria-label="circle">
              <Heart className="size-4" />
            </Button>
            <Button shape="square" variant="ghost" aria-label="square">
              <Heart className="size-4" />
            </Button>
          </Row>
          <Row label="state">
            <Button variant="primary" loading>
              loading
            </Button>
            <Button variant="primary" disabled>
              disabled
            </Button>
          </Row>
        </Section>

        <Section title="Card">
          <Row label="size">
            {CARD_SIZES.map((s) => (
              <Card key={s} size={s} className="w-56">
                <CardTitle>Card {s}</CardTitle>
                <p>Body text for a {s} card.</p>
                <CardActions>
                  <Button size="sm" variant="primary">
                    Action
                  </Button>
                </CardActions>
              </Card>
            ))}
          </Row>
          <Row label="bordered / image">
            <Card bordered className="w-56">
              <CardTitle>Bordered</CardTitle>
              <p>With card-border.</p>
            </Card>
            <Card className="w-56" image={<div className="aspect-video w-full bg-base-300" />}>
              <CardTitle>With image</CardTitle>
              <p>Image slot above the body.</p>
            </Card>
          </Row>
        </Section>

        <Section title="Countdown">
          <CountdownDemo />
          <Row label="digits (value 7)">
            {COUNTDOWN_DIGITS.map((d) => (
              <div key={d} className="flex flex-col items-center gap-1 text-xs">
                <Countdown value={7} digits={d} className="font-mono text-3xl" />
                {d}
              </div>
            ))}
          </Row>
          <Row label="size (text classes)">
            {COUNTDOWN_TEXT_SIZES.map((t) => (
              <div key={t} className="flex flex-col items-center gap-1 text-xs">
                <Countdown value={42} className={`font-mono ${t}`} />
                {t}
              </div>
            ))}
          </Row>
          <Row label="clamped (-5 and 1500)">
            <Countdown value={-5} className="font-mono text-3xl" />
            <Countdown value={1500} className="font-mono text-3xl" />
          </Row>
        </Section>

        <Section title="Dropdown">
          <Row label="align (click to open)">
            {DROPDOWN_ALIGNS.map((a) => (
              <DropdownDemo key={a} label={a} align={a} />
            ))}
          </Row>
          <Row label="position">
            {DROPDOWN_POSITIONS.map((p) => (
              <DropdownDemo key={p} label={p} position={p} />
            ))}
          </Row>
          <Row label="custom trigger / disabled">
            <Dropdown
              trigger={<Avatar placeholder="AB" size="xs" />}
              triggerProps={{
                variant: 'ghost',
                size: 'sm',
                shape: 'circle',
                'aria-label': 'Avatar menu'
              }}
            >
              <li>
                <button type="button">Item</button>
              </li>
            </Dropdown>
            <Dropdown trigger="disabled" triggerProps={{ disabled: true }} />
          </Row>
        </Section>

        <Section title="Fieldset · Label · Input">
          <Row label="composed">
            <Fieldset legend="Account" bordered className="w-80">
              <Label htmlFor="pg-email">Email</Label>
              <Input id="pg-email" type="email" placeholder="you@example.com" className="w-full" />
              <Label htmlFor="pg-password">Password</Label>
              <Input id="pg-password" type="password" className="w-full" />
              <FieldsetLabel>FieldsetLabel hint text.</FieldsetLabel>
            </Fieldset>
            <Fieldset bordered disabled className="w-80">
              <FieldsetLegend>Disabled (custom legend)</FieldsetLegend>
              <Label htmlFor="pg-disabled">Name</Label>
              <Input id="pg-disabled" placeholder="Locked by the fieldset" className="w-full" />
            </Fieldset>
            <Fieldset legend="Not bordered" className="w-80">
              <Input placeholder="Plain fieldset" className="w-full" />
            </Fieldset>
          </Row>
          <Row label="input variant">
            {INPUT_VARIANTS.map((v) => (
              <Input key={v} variant={v} placeholder={v} className="w-40" />
            ))}
          </Row>
          <Row label="input size">
            {INPUT_SIZES.map((s) => (
              <Input key={s} size={s} placeholder={s} className="w-40" />
            ))}
          </Row>
        </Section>

        <Section title="Progress">
          <Row label="variant (value 60 of 100)">
            {PROGRESS_VARIANTS.map((v) => (
              <div key={v} className="flex w-40 flex-col gap-1 text-xs">
                {v}
                <Progress variant={v} value={60} max={100} aria-label={`${v} progress`} />
              </div>
            ))}
          </Row>
          <Row label="height (className)">
            {(['h-1', 'h-2', 'h-4'] as const).map((h) => (
              <div key={h} className="flex w-40 flex-col gap-1 text-xs">
                {h}
                <Progress variant="primary" value={40} max={100} className={h} aria-label={h} />
              </div>
            ))}
          </Row>
          <Row label="indeterminate (no value) / empty / full">
            <Progress variant="primary" className="w-40" aria-label="Loading" />
            <Progress variant="primary" value={0} max={100} className="w-40" aria-label="Empty" />
            <Progress variant="primary" value={100} max={100} className="w-40" aria-label="Full" />
          </Row>
        </Section>

        <Section title="Range">
          <RangeDemo />
          <Row label="variant">
            {RANGE_VARIANTS.map((v) => (
              <div key={v} className="flex w-40 flex-col gap-1 text-xs">
                {v}
                <Range variant={v} defaultValue={60} />
              </div>
            ))}
          </Row>
          <Row label="size">
            {RANGE_SIZES.map((s) => (
              <div key={s} className="flex w-40 flex-col gap-1 text-xs">
                {s}
                <Range size={s} variant="primary" defaultValue={60} />
              </div>
            ))}
          </Row>
        </Section>

        <Section title="Toast">
          <p className="text-sm opacity-60">
            Real toasts are fixed to the window; these are pinned inside their boxes with{' '}
            <code>absolute</code>.
          </p>
          <Row label="position">
            {TOAST_VERTICAL.flatMap((v) =>
              TOAST_HORIZONTAL.map((h) => (
                <div
                  key={`${v}-${h}`}
                  className="relative h-40 w-56 rounded-box border border-base-300 p-2 text-xs opacity-80"
                >
                  {v} · {h}
                  <Toast vertical={v} horizontal={h} className="absolute">
                    <ToastMessage variant="info" className="py-2 text-xs">
                      Saved
                    </ToastMessage>
                  </Toast>
                </div>
              ))
            )}
          </Row>
          <ToastStoreDemo />
          <Row label="variant (stacked)">
            <div className="relative h-80 w-80 rounded-box border border-base-300">
              <Toast className="absolute">
                {TOAST_VARIANTS.map((v) => (
                  <ToastMessage key={v} variant={v}>
                    {v} message
                  </ToastMessage>
                ))}
              </Toast>
            </div>
          </Row>
        </Section>

        <Section title="Tooltip">
          <Row label="variant (hover)">
            {TOOLTIP_VARIANTS.map((v) => (
              <Tooltip key={v} tip={`${v} tooltip`} variant={v}>
                <Button>{v}</Button>
              </Tooltip>
            ))}
          </Row>
          <Row label="position (hover)">
            {TOOLTIP_POSITIONS.map((p) => (
              <Tooltip key={p} tip={p} position={p}>
                <Button variant="outline">{p}</Button>
              </Tooltip>
            ))}
          </Row>
          <Row label="open / rich content">
            {/* Extra top margin so the always-open tip doesn't overlap the row label. */}
            <Tooltip tip="Always open" open variant="primary" className="mt-8">
              <Button>open</Button>
            </Tooltip>
            <Tooltip
              tip={
                <span className="flex items-center gap-1">
                  <Heart className="size-3" /> Rich <b>content</b>
                </span>
              }
            >
              <Button variant="ghost">rich content</Button>
            </Tooltip>
          </Row>
        </Section>

        <Section title="Fab">
          <p className="text-sm opacity-60">
            Click a trigger to open its speed dial. Real FABs are fixed to the window; these are
            pinned inside their boxes with <code>absolute</code>.
          </p>
          <Row label="single / speed dial / flower">
            <FabDemo label="single" />
            <FabDemo label="speed dial" actions={3} />
            <FabDemo label="flower" actions={3} flower />
          </Row>
        </Section>

        <Section title="List">
          <Row label="boxed">
            <ListDemo />
          </Row>
          <Row label="plain">
            <ListDemo boxed={false} />
          </Row>
        </Section>

        <Section title="Loader">
          <Row label="size">
            {LOADER_SIZES.map((s) => (
              <div key={s} className="flex flex-col items-center gap-1 text-xs">
                <Loader size={s} />
                {s}
              </div>
            ))}
          </Row>
          <Row label="variant">
            {LOADER_VARIANTS.map((v) => (
              <div key={v} className="flex flex-col items-center gap-1 text-xs">
                <Loader variant={v} size="lg" />
                {v}
              </div>
            ))}
          </Row>
        </Section>

        <Section title="Modal">
          <ModalDemo />
        </Section>
      </div>
    </div>
  )
}

type NavItem = { id: string; title: string }

// Reads the sections from the page rather than a separate list, so a new section can't be left out.
function PlaygroundNav({ contentRef }: { contentRef: RefObject<HTMLDivElement | null> }) {
  const [items, setItems] = useState<NavItem[]>([])
  const [active, setActive] = useState<string | null>(null)
  // Set while a click scrolls the page, so the sections it passes don't take the highlight.
  // The last few sections can't reach the top of the window, so they'd never get it back.
  const jumpingTo = useRef<string | null>(null)

  useEffect(() => {
    const sections = Array.from(contentRef.current?.querySelectorAll('section[id]') ?? [])
    setItems(sections.map((el) => ({ id: el.id, title: el.getAttribute('aria-label') ?? el.id })))

    // A thin band near the top of the window, below the title bar: whichever section crosses
    // it is the one being read.
    const observer = new IntersectionObserver(
      (entries) => {
        if (jumpingTo.current) return
        const hit = entries.find((e) => e.isIntersecting)
        if (hit) setActive(hit.target.id)
      },
      { rootMargin: '-64px 0px -70% 0px' }
    )
    sections.forEach((el) => observer.observe(el))
    const endJump = (): void => void (jumpingTo.current = null)
    window.addEventListener('scrollend', endJump)
    return () => {
      observer.disconnect()
      window.removeEventListener('scrollend', endJump)
    }
  }, [contentRef])

  return (
    // Hidden on narrow windows, where it would squeeze the demos.
    <nav
      aria-label="Components"
      className="sticky top-16 hidden max-h-[calc(100vh-11rem)] w-40 shrink-0 self-start overflow-y-auto lg:block"
    >
      <ul className="menu menu-sm w-full p-0">
        {items.map(({ id, title }) => (
          <li key={id}>
            {/* Buttons, not #anchor links: the router uses the URL hash, so an anchor would
                navigate away from the page. */}
            <button
              type="button"
              className={active === id ? 'menu-active' : ''}
              aria-current={active === id ? 'true' : undefined}
              onClick={() => {
                jumpingTo.current = id
                setActive(id)
                document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }}
            >
              {title}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function DropdownDemo({
  label,
  ...props
}: { label: string } & Pick<Parameters<typeof Dropdown>[0], 'align' | 'position'>) {
  return (
    <Dropdown trigger={label} triggerProps={{ variant: 'outline' }} {...props}>
      <DropdownHeader>Header</DropdownHeader>
      <li>
        <button type="button">
          <Heart className="size-4" /> With icon
        </button>
      </li>
      <li>
        <button type="button">Plain item</button>
      </li>
    </Dropdown>
  )
}

function ListDemo({ boxed }: { boxed?: boolean }) {
  return (
    <List boxed={boxed} className="w-96">
      <ListHeader>Recent episodes</ListHeader>
      {['Morning mix', 'Late night session', 'Guest hour'].map((title, i) => (
        <ListRow key={title} className="items-center">
          <Avatar placeholder={i + 1} size="xs" shape="rounded" />
          <div>
            <div className="text-sm font-medium">{title}</div>
            <div className="text-xs opacity-60">Episode {i + 1}</div>
          </div>
          <Button variant="ghost" size="sm" shape="square" aria-label="Favourite">
            <Heart className="size-4" />
          </Button>
        </ListRow>
      ))}
    </List>
  )
}

// Unlike the static demos, these go through the real store and show up in the app's Toaster.
function ToastStoreDemo() {
  const show = useToast((s) => s.show)
  const clear = useToast((s) => s.clear)
  const count = useToast((s) => s.toasts.length)

  return (
    <Row label="store (click to show; auto-dismisses after 4s)">
      {TOAST_VARIANTS.map((v) => (
        <Button key={v} variant="outline" onClick={() => show(`${v} toast`, { variant: v })}>
          {v}
        </Button>
      ))}
      <Button variant="outline" onClick={() => show('Stays until dismissed', { duration: 0 })}>
        sticky
      </Button>
      <Button variant="ghost" onClick={clear} disabled={count === 0}>
        clear ({count})
      </Button>
    </Row>
  )
}

function ModalDemo() {
  const [openAt, setOpenAt] = useState<Prop<typeof Modal, 'position'> | null>(null)
  const close = (): void => setOpenAt(null)

  return (
    <Row label="position (click to open; Esc or backdrop closes)">
      {MODAL_POSITIONS.map((p) => (
        <Button key={p} variant="outline" onClick={() => setOpenAt(p)}>
          {p}
        </Button>
      ))}
      {/* One modal reused for every position, so the demo mirrors real single-dialog usage. */}
      <Modal
        open={openAt !== null}
        onClose={close}
        position={openAt ?? 'middle'}
        title={`Modal · ${openAt ?? ''}`}
        actions={
          <>
            <Button variant="ghost" onClick={close}>
              Cancel
            </Button>
            <Button variant="primary" onClick={close}>
              Confirm
            </Button>
          </>
        }
      >
        <p className="py-4 text-sm">Body content goes here.</p>
      </Modal>
    </Row>
  )
}

function FabDemo({
  label,
  actions = 0,
  flower = false
}: {
  label: string
  actions?: number
  flower?: boolean
}) {
  return (
    <div className="relative h-56 w-56 rounded-box border border-base-300 p-2 text-xs opacity-80">
      {label}
      <Fab flower={flower} className="absolute right-4 bottom-4">
        {/* Focusable div rather than a button: DaisyUI opens the dial on :focus-within. */}
        <div tabIndex={0} role="button" className="btn btn-circle btn-lg btn-primary">
          <Plus className="size-6" />
        </div>
        {Array.from({ length: actions }, (_, i) => (
          <Button key={i} shape="circle" size="lg" aria-label={`Action ${i + 1}`}>
            {i + 1}
          </Button>
        ))}
      </Fab>
    </div>
  )
}

// Ticks for real, to show the digits rolling over.
function CountdownDemo() {
  const [left, setLeft] = useState(3725)
  const [running, setRunning] = useState(true)

  useEffect(() => {
    if (!running) return
    const id = setInterval(() => setLeft((s) => (s > 0 ? s - 1 : 3725)), 1000)
    return () => clearInterval(id)
  }, [running])

  return (
    <Row label="live (hours : minutes : seconds)">
      <span className="flex font-mono text-4xl leading-none">
        <Countdown
          value={Math.floor(left / 3600)}
          digits={2}
          aria-label={`${Math.floor(left / 3600)} hours`}
        />
        :
        <Countdown
          value={Math.floor(left / 60) % 60}
          digits={2}
          aria-label={`${Math.floor(left / 60) % 60} minutes`}
        />
        :
        <Countdown value={left % 60} digits={2} aria-label={`${left % 60} seconds`} />
      </span>
      <Button variant="outline" size="sm" onClick={() => setRunning((r) => !r)}>
        {running ? 'Pause' : 'Resume'}
      </Button>
    </Row>
  )
}

function RangeDemo() {
  const [value, setValue] = useState(40)
  return (
    <Row label="controlled">
      <Range
        className="w-64"
        min={0}
        max={100}
        value={value}
        onChange={(e) => setValue(Number(e.target.value))}
        aria-label="Demo range"
      />
      <span className="text-sm tabular-nums">{value}</span>
    </Row>
  )
}

function sectionId(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    // scroll-mt clears the sticky title bar when the nav scrolls a section into view.
    <section id={sectionId(title)} aria-label={title} className="flex scroll-mt-16 flex-col gap-4">
      <h2 className="border-b border-base-300 pb-2 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs tracking-wide uppercase opacity-50">{label}</span>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </div>
  )
}
