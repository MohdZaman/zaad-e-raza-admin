import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';

import {
    LayoutDashboard,
    Inbox,
    Package,
    FileText,
    Image,
    Users,
    Settings,
    LogOut,
    Plus,
    Search,
    Menu,
    X,
    ExternalLink,
    Download,
    Check,
    Eye,
    Calendar,
    BookOpen,
    Images,
    Layers,
    HelpCircle,
    MessageSquare,
    Compass,
    Navigation,
    Shield,
    ArrowUpRight
} from 'lucide-react';

import BookingInvoiceForm, {
    paymentTypes
} from './BookingInvoiceForm.jsx';

import './style.css';


// ==================== API CONFIGURATION ====================

const BASE = (
    import.meta.env.VITE_API_URL ||
    'http://localhost:5001'
).replace(/\/$/, '') + '/api/admin-panel';


// ==================== SESSION MANAGEMENT ====================

const TOKEN_KEY = 'adminToken';

let token = sessionStorage.getItem(TOKEN_KEY) || '';

function saveSession(newToken) {
    token = newToken;
    sessionStorage.setItem(TOKEN_KEY, newToken);
}

function clearSession() {
    token = '';
    sessionStorage.removeItem(TOKEN_KEY);
}


// ==================== API REQUEST ====================

const api = async (path, method = 'GET', body) => {

    const fd = body instanceof FormData;
    const requestToken = token;

    const response = await fetch(BASE + path, {
        method,

        headers: {
            ...(requestToken
                ? {
                    Authorization: `Bearer ${requestToken}`
                }
                : {}),

            ...(body && !fd
                ? {
                    'Content-Type': 'application/json'
                }
                : {})
        },

        body: body
            ? fd
                ? body
                : JSON.stringify(body)
            : undefined
    });

    // Handle expired or revoked sessions
    if (
        response.status === 401 &&
        requestToken &&
        requestToken === token
    ) {
        clearSession();

        window.dispatchEvent(
            new Event('session-expired')
        );
    }

    if (!response.ok) {

        const data = await response.json().catch(() => ({}));

        throw new Error(
            data.message ||
            `Request failed (${response.status})`
        );
    }

    return response.headers
        .get('content-type')
        ?.includes('application/pdf')
        ? response.blob()
        : response.json();
};


// ==================== HELPER FUNCTIONS ====================

const INR = n =>
    new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 2
    }).format(Number(n) || 0);

const date = value =>
    value
        ? new Date(value).toLocaleDateString('en-IN')
        : '—';

const today = () => {

    const parts = Object.fromEntries(
        new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Asia/Kolkata',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        })
            .formatToParts(new Date())
            .map(p => [p.type, p.value])
    );

    return `${parts.year}-${parts.month}-${parts.day}`;
};

const human = value =>
    String(value || 'new').replaceAll('_', ' ');

const initials = value =>
    String(value || 'Admin')
        .split(' ')
        .slice(0, 2)
        .map(x => x[0])
        .join('')
        .toUpperCase();


// ==================== SIDEBAR NAVIGATION ====================

const groups = [
    [
        'Workspace',
        [
            [
                'dashboard',
                'Overview',
                LayoutDashboard,
                ['owner', 'editor', 'agent', 'billing']
            ],
            [
                'enquiries',
                'Enquiries',
                Inbox,
                ['owner', 'agent']
            ],
            [
                'invoices',
                'Invoices',
                FileText,
                ['owner', 'billing']
            ]
        ]
    ],

    [
        'Website content',
        [
            ['packages', 'Packages', Package],
            ['pages', 'Pages', Layers],
            ['media', 'Media library', Image],
            ['gallery', 'Gallery', Images],
            ['articles', 'Articles', BookOpen],
            ['events', 'Events', Calendar],
            ['services', 'Services', Compass],
            ['faqs', 'FAQs', HelpCircle],
            ['testimonials', 'Testimonials', MessageSquare],
            ['guides', 'Journey guides', BookOpen],
            ['navigation', 'Navigation', Navigation],
            ['settings', 'Website settings', Settings]
        ]
    ],

    [
        'Administration',
        [
            ['users', 'Admin users', Users, ['owner']],
            ['audit', 'Audit log', Shield, ['owner']]
        ]
    ]
];

const titles = Object.fromEntries(
    groups.flatMap(group =>
        group[1].map(item => [item[0], item[1]])
    )
);

const subtitles = {
    dashboard:
        'Here’s what’s happening across your travel business.',

    enquiries:
        'Manage pilgrimage enquiries and follow up with customers.',

    invoices:
        'Create professional invoices and track outstanding balances.',

    packages:
        'Manage travel packages, prices, hotels and published details.',

    media:
        'Upload, organize and reuse your website images.',

    users:
        'Control administrator access and permissions.'
};


// ==================== REUSABLE COMPONENTS ====================

function Field({ label, children, wide = false }) {

    return (
        <label className={'field ' + (wide ? 'wide' : '')}>
            <span>{label}</span>
            {children}
        </label>
    );
}


function Badge({ value }) {

    return (
        <span
            className={'badge ' + String(value).toLowerCase()}
        >
            {human(value)}
        </span>
    );
}


function Empty({ text = 'No records yet.' }) {

    return (
        <div className="empty">
            <Inbox size={30} />

            <h3>{text}</h3>

            <p>
                Records will appear here when they are available.
            </p>
        </div>
    );
}


function Modal({
    title,
    children,
    close,
    wide = false
}) {

    useEffect(() => {

        const handleEscape = event => {
            if (event.key === 'Escape') {
                close();
            }
        };

        window.addEventListener(
            'keydown',
            handleEscape
        );

        return () =>
            window.removeEventListener(
                'keydown',
                handleEscape
            );

    }, [close]);

    return (
        <div
            className="overlay"
            onMouseDown={event => {
                if (event.target === event.currentTarget) {
                    close();
                }
            }}
        >
            <section
                className={'modal ' + (wide ? 'large' : '')}
                role="dialog"
                aria-modal="true"
                aria-label={title}
            >
                <header>
                    <h2>{title}</h2>

                    <button
                        className="iconbtn"
                        onClick={close}
                        aria-label="Close"
                    >
                        <X />
                    </button>
                </header>

                {children}
            </section>
        </div>
    );
}


function Table({ head, children }) {

    return (
        <div className="tablewrap">
            <table>
                <thead>
                    <tr>
                        {head.map(item => (
                            <th key={item}>{item}</th>
                        ))}
                    </tr>
                </thead>

                <tbody>
                    {children}
                </tbody>
            </table>
        </div>
    );
}


function SearchBox({
    value,
    onChange,
    placeholder = 'Search records…'
}) {

    return (
        <div className="search">

            <Search size={17} />

            <input
                aria-label={placeholder}
                placeholder={placeholder}
                value={value}
                onChange={event =>
                    onChange(event.target.value)
                }
            />

        </div>
    );
}


// ==================== CUSTOM HOOK ====================

function useRecords(path, notify) {

    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const load = async () => {

        setLoading(true);
        setError('');

        try {

            const data = await api(path);

            setRows(data);

        } catch (error) {

            setError(error.message);
            notify(error.message, true);

        } finally {

            setLoading(false);

        }
    };

    useEffect(() => {
        load();
    }, [path]);

    return {
        rows,
        loading,
        error,
        load
    };
}


function Result({
    loading,
    error,
    empty,
    children
}) {

    if (loading) {
        return (
            <div className="empty">
                Loading…
            </div>
        );
    }

    if (error) {
        return (
            <div className="empty error">
                {error}
            </div>
        );
    }

    if (empty) {
        return <Empty />;
    }

    return children;
}


// ==================== LOGIN PAGE ====================

function Login({ onLogin }) {

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    const handleLogin = async event => {

        event.preventDefault();

        setBusy(true);
        setError('');

        try {

            const data = await api(
                '/auth/login',
                'POST',
                {
                    email,
                    password
                }
            );

            // Save JWT for browser refresh
            saveSession(data.token);

            onLogin(data.user);

        } catch (error) {

            setError(error.message);

        } finally {

            setBusy(false);

        }
    };

    return (
        <div className="login">

            <div className="loginbrand">

                <div className="brandmark">
                    ZR
                </div>

                <h1>ZAAD-E-RAZA</h1>

                <p>Travel management workspace</p>

                <div className="loginquote">
                    Thoughtfully managing every sacred journey.
                </div>

            </div>

            <form
                className="loginform"
                onSubmit={handleLogin}
            >

                <span className="eyebrow">
                    ADMIN PORTAL
                </span>

                <h1>Welcome back</h1>

                <p>
                    Sign in with your administrator account.
                </p>

                <Field label="Email address">
                    <input
                        type="email"
                        required
                        value={email}
                        onChange={event =>
                            setEmail(event.target.value)
                        }
                        autoComplete="username"
                    />
                </Field>

                <Field label="Password">
                    <input
                        type="password"
                        required
                        value={password}
                        onChange={event =>
                            setPassword(event.target.value)
                        }
                        autoComplete="current-password"
                    />
                </Field>

                {error && (
                    <div className="error">
                        {error}
                    </div>
                )}

                <button
                    className="primary"
                    disabled={busy}
                >
                    {busy ? 'Signing in…' : 'Sign in'}
                </button>

                <small>
                    Authorized staff only · Secure workspace
                </small>

            </form>

        </div>
    );
}


// ==================== DASHBOARD ====================

function Dashboard({ user, go, notify }) {

    const [data, setData] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {

        api('/dashboard')
            .then(setData)
            .catch(error => setError(error.message));

    }, []);

    if (error) {
        return (
            <div className="error">
                {error}
            </div>
        );
    }

    if (!data) {
        return (
            <div className="empty">
                Loading dashboard…
            </div>
        );
    }

    const stats = [
        [
            'Total enquiries',
            data.queries,
            Inbox,
            'enquiries'
        ],
        [
            'New enquiries',
            data.newQueries,
            MessageSquare,
            'enquiries'
        ],
        [
            'Travel packages',
            data.packages,
            Package,
            'packages'
        ],
        [
            'Invoices issued',
            data.invoices,
            FileText,
            'invoices'
        ]
    ].filter(item => item[1] != null);

    return (
        <>

            <div className="welcome">

                <div>
                    <span className="eyebrow">
                        BUSINESS OVERVIEW
                    </span>

                    <h2>
                        Welcome, {user.name.split(' ')[0]}.
                    </h2>

                    <p>
                        Manage your packages, customers and sacred
                        journeys in one place.
                    </p>
                </div>

                <span className="welcomeornament">
                    ZR
                </span>

            </div>

            <div className="stats">

                {stats.map(([name, number, Icon, path]) => (

                    <button
                        className="stat"
                        key={name}
                        onClick={() => go(path)}
                    >

                        <span>
                            <Icon size={20} />
                            <ArrowUpRight size={15} />
                        </span>

                        <strong>{number}</strong>

                        <small>{name}</small>

                    </button>

                ))}

            </div>

            {data.invoices != null && (

                <section className="panel">

                    <div className="panelhead">

                        <div>
                            <h2>Billing overview</h2>
                            <p>Non-void invoices · All time</p>
                        </div>

                        <button
                            className="secondary"
                            onClick={() => go('invoices')}
                        >
                            View invoices
                        </button>

                    </div>

                    <div className="billingstats">

                        {[
                            ['Total invoiced', data.billed],
                            ['Payments received', data.paid],
                            [
                                'Outstanding balance',
                                data.billed - data.paid
                            ]
                        ].map(([label, value]) => (

                            <div key={label}>
                                <small>{label}</small>

                                <strong>
                                    {INR(value / 100)}
                                </strong>
                            </div>

                        ))}

                    </div>

                </section>

            )}

            {data.queries != null && (

                <section className="panel">

                    <div className="panelhead">

                        <h2>Recent enquiries</h2>

                        <button
                            className="secondary"
                            onClick={() => go('enquiries')}
                        >
                            View all
                        </button>

                    </div>

                    {data.recent.length ? (

                        <Table
                            head={[
                                'Customer',
                                'Package',
                                'Status',
                                'Received'
                            ]}
                        >

                            {data.recent.map(query => (

                                <tr key={query._id}>

                                    <td>
                                        <b>{query.name}</b>
                                        <small>{query.email}</small>
                                    </td>

                                    <td>
                                        {query.packageName ||
                                            'General enquiry'}
                                    </td>

                                    <td>
                                        <Badge value={query.status} />
                                    </td>

                                    <td>
                                        {date(query.createdAt)}
                                    </td>

                                </tr>

                            ))}

                        </Table>

                    ) : (
                        <Empty />
                    )}

                </section>

            )}

        </>
    );
}


// ==================== ENQUIRIES PAGE ====================

function Enquiries({
    notify,
    user,
    onInvoice
}) {

    const {
        rows,
        loading,
        error,
        load
    } = useRecords('/enquiries', notify);

    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState('all');
    const [edit, setEdit] = useState(null);
    const [busy, setBusy] = useState(false);

    const shown = rows.filter(query =>

        (
            filter === 'all' ||
            String(query.status || 'new').toLowerCase() === filter
        ) &&

        JSON.stringify([
            query.name,
            query.email,
            query.phone,
            query.packageName,
            query._id
        ])
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    const handleUpdate = async event => {

        event.preventDefault();

        setBusy(true);

        try {

            await api(
                '/enquiries/' + edit._id,
                'PATCH',
                {
                    status: edit.status,
                    notes: edit.notes,
                    assignedTo: edit.assignedTo
                }
            );

            setEdit(null);

            notify('Enquiry updated');

            load();

        } catch (error) {

            notify(error.message, true);

        } finally {

            setBusy(false);

        }
    };

    return (
        <section className="panel">

            <div className="toolbar">

                <SearchBox
                    value={search}
                    onChange={setSearch}
                />

                <select
                    aria-label="Status"
                    value={filter}
                    onChange={event =>
                        setFilter(event.target.value)
                    }
                >

                    {[
                        'all',
                        'new',
                        'in_review',
                        'responded',
                        'resolved'
                    ].map(status => (

                        <option key={status} value={status}>
                            {human(status)}
                        </option>

                    ))}

                </select>

                <span className="muted">
                    {shown.length} enquiries
                </span>

            </div>

            <Result
                loading={loading}
                error={error}
                empty={!shown.length}
            >

                <Table
                    head={[
                        'Customer',
                        'Package / Travel',
                        'Travellers',
                        'Status',
                        'Received',
                        'Action'
                    ]}
                >

                    {shown.map(query => (

                        <tr key={query._id}>

                            <td>
                                <b>{query.name}</b>
                                <small>{query.email}</small>
                                <small>{query.phone}</small>
                            </td>

                            <td>
                                {query.packageName || 'General'}

                                <small>
                                    {date(query.travelDate)}
                                </small>
                            </td>

                            <td>
                                {query.travellers || '—'}
                            </td>

                            <td>
                                <Badge value={query.status} />
                            </td>

                            <td>
                                {date(query.createdAt)}
                            </td>

                            <td>

                                <button
                                    className="secondary"
                                    onClick={() =>
                                        setEdit({
                                            ...query,

                                            status: String(
                                                query.status || 'new'
                                            ).toLowerCase(),

                                            notes:
                                                query.adminNotes || '',

                                            assignedTo:
                                                query.assignedTo || ''
                                        })
                                    }
                                >
                                    Manage
                                </button>

                            </td>

                        </tr>

                    ))}

                </Table>

            </Result>

            {edit && (

                <Modal
                    title="Manage enquiry"
                    close={() => setEdit(null)}
                >

                    <form onSubmit={handleUpdate}>

                        <div className="customerbox">

                            <b>{edit.name}</b>

                            <p>
                                {edit.email} · {edit.phone}
                            </p>

                            <p>
                                {edit.packageName || 'General enquiry'}
                                {' · '}
                                {edit.travellers || '—'} travellers
                                {' · '}
                                {date(edit.travelDate)}
                            </p>

                            <p>
                                {edit.message || 'No message'}
                            </p>

                            <small>
                                ID: {edit.queryId || edit._id}
                            </small>

                        </div>

                        <div className="formgrid">

                            <Field label="Status">

                                <select
                                    value={edit.status}
                                    onChange={event =>
                                        setEdit({
                                            ...edit,
                                            status: event.target.value
                                        })
                                    }
                                >

                                    {[
                                        'new',
                                        'in_review',
                                        'responded',
                                        'resolved'
                                    ].map(status => (

                                        <option
                                            key={status}
                                            value={status}
                                        >
                                            {human(status)}
                                        </option>

                                    ))}

                                </select>

                            </Field>

                            <Field label="Assigned administrator">

                                <input
                                    value={edit.assignedTo}
                                    onChange={event =>
                                        setEdit({
                                            ...edit,
                                            assignedTo: event.target.value
                                        })
                                    }
                                    placeholder="Admin email or name"
                                />

                            </Field>

                            <Field label="Internal notes" wide>

                                <textarea
                                    rows="4"
                                    value={edit.notes}
                                    onChange={event =>
                                        setEdit({
                                            ...edit,
                                            notes: event.target.value
                                        })
                                    }
                                />

                            </Field>

                        </div>

                        <div className="actions">

                            {user.role === 'owner' && (

                                <button
                                    type="button"
                                    className="secondary"
                                    onClick={() => onInvoice(edit)}
                                >
                                    Create invoice
                                </button>

                            )}

                            <button
                                className="primary"
                                disabled={busy}
                            >
                                Save changes
                            </button>

                        </div>

                    </form>

                </Modal>

            )}

        </section>
    );
}


// ==================== CONTENT MANAGEMENT ====================

const blankContent = {
    title: '',
    slug: '',
    body: '',
    image: '',
    images: [],
    order: 0,
    category: 'economy',
    journeyType: 'umrah',
    price: '',
    duration: '',
    makkahHotel: '',
    madinahHotel: '',
    inclusions: '',
    exclusions: '',
    itinerary: '',
    featured: false
};


function ContentPage({ kind, notify }) {

    const {
        rows,
        loading,
        error,
        load
    } = useRecords('/content/' + kind, notify);

    const [search, setSearch] = useState('');
    const [edit, setEdit] = useState(null);
    const [preview, setPreview] = useState(null);
    const [busy, setBusy] = useState(false);

    const shown = rows.filter(item =>
        item.title
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    const action = async (fn, message) => {

        setBusy(true);

        try {

            await fn();

            notify(message);

            load();

            return true;

        } catch (error) {

            notify(error.message, true);

            return false;

        } finally {

            setBusy(false);

        }
    };

    const path = item =>
        `/content/${kind}/${item._id}`;

    const field = (key, label, options = {}) => (

        <Field
            label={label}
            wide={options.wide}
        >

            {options.area ? (

                <textarea
                    rows={options.rows || 3}
                    value={edit[key] ?? ''}
                    onChange={event =>
                        setEdit({
                            ...edit,
                            [key]: event.target.value
                        })
                    }
                />

            ) : (

                <input
                    required={options.required}
                    type={options.type || 'text'}
                    min={
                        options.type === 'number'
                            ? 0
                            : undefined
                    }
                    step={
                        options.type === 'number'
                            ? '0.01'
                            : undefined
                    }
                    value={edit[key] ?? ''}
                    onChange={event =>
                        setEdit({
                            ...edit,
                            [key]: event.target.value
                        })
                    }
                />

            )}

        </Field>
    );

    const handleSave = async event => {

        event.preventDefault();

        const id = edit._id;

        const data = { ...edit };

        delete data._id;

        const saved = await action(

            () => api(
                '/content/' + kind + (id ? '/' + id : ''),
                id ? 'PUT' : 'POST',
                data
            ),

            'Draft saved'
        );

        if (saved) {
            setEdit(null);
        }
    };

    return (
        <section className="panel">

            <div className="toolbar">

                <SearchBox
                    value={search}
                    onChange={setSearch}
                />

                <button
                    className="primary push"
                    onClick={() =>
                        setEdit({ ...blankContent })
                    }
                >
                    <Plus size={17} />

                    Add {kind === 'packages' ? 'package' : 'entry'}
                </button>

            </div>

            <Result
                loading={loading}
                error={error}
                empty={!shown.length}
            >

                <Table
                    head={[
                        'Title',

                        kind === 'packages'
                            ? 'Price / Category'
                            : 'Slug',

                        'Status',
                        'Updated',
                        'Actions'
                    ]}
                >

                    {shown.map(item => (

                        <tr key={item._id}>

                            <td>
                                <div className="titlecell">

                                    {item.draft.image && (
                                        <img
                                            src={item.draft.image}
                                            alt=""
                                        />
                                    )}

                                    <b>{item.title}</b>

                                </div>
                            </td>

                            <td>

                                {kind === 'packages' ? (

                                    <>
                                        {INR(item.draft.price)}

                                        <small>
                                            {human(item.draft.category)}
                                        </small>
                                    </>

                                ) : (
                                    item.draft.slug || '—'
                                )}

                            </td>

                            <td>

                                <Badge
                                    value={
                                        item.published
                                            ? JSON.stringify(item.draft) ===
                                                JSON.stringify(item.published)
                                                ? 'published'
                                                : 'unpublished changes'
                                            : 'draft'
                                    }
                                />

                            </td>

                            <td>
                                {date(item.updatedAt)}
                            </td>

                            <td>

                                <div className="inlineactions">

                                    <button
                                        className="secondary"
                                        onClick={() =>
                                            setEdit({
                                                ...blankContent,
                                                ...item.draft,
                                                _id: item._id
                                            })
                                        }
                                    >
                                        Edit
                                    </button>

                                    <button
                                        className="secondary"
                                        onClick={() =>
                                            setPreview(item.draft)
                                        }
                                    >
                                        <Eye size={15} />
                                        Preview
                                    </button>

                                    <button
                                        className="secondary"
                                        disabled={busy}
                                        onClick={() =>
                                            action(
                                                () => api(
                                                    path(item) + '/publish',
                                                    'POST',
                                                    {}
                                                ),
                                                'Published'
                                            )
                                        }
                                    >
                                        Publish
                                    </button>

                                    {item.published && (

                                        <button
                                            className="secondary"
                                            disabled={busy}
                                            onClick={() =>
                                                action(
                                                    () => api(
                                                        path(item) + '/publish',
                                                        'POST',
                                                        {
                                                            unpublish: true
                                                        }
                                                    ),
                                                    'Unpublished'
                                                )
                                            }
                                        >
                                            Unpublish
                                        </button>

                                    )}

                                    <button
                                        className="danger"
                                        disabled={busy}
                                        onClick={() =>
                                            confirm(
                                                'Permanently delete this content?'
                                            ) &&

                                            action(
                                                () => api(
                                                    path(item),
                                                    'DELETE'
                                                ),
                                                'Deleted'
                                            )
                                        }
                                    >
                                        Delete
                                    </button>

                                </div>

                            </td>

                        </tr>

                    ))}

                </Table>

            </Result>

            {edit && (

                <Modal
                    title={edit._id ? 'Edit draft' : 'Create draft'}
                    close={() => setEdit(null)}
                    wide
                >

                    <form onSubmit={handleSave}>

                        <div className="formgrid">

                            {field('title', 'Title', {
                                required: true
                            })}

                            {field('slug', 'Slug / section key')}

                            {kind === 'packages' && (

                                <>

                                    <Field label="Category">

                                        <select
                                            value={edit.category}
                                            onChange={event =>
                                                setEdit({
                                                    ...edit,
                                                    category: event.target.value
                                                })
                                            }
                                        >

                                            {[
                                                'economy',
                                                'deluxe',
                                                'premium'
                                            ].map(category => (

                                                <option key={category}>
                                                    {category}
                                                </option>

                                            ))}

                                        </select>

                                    </Field>

                                    <Field label="Journey type">

                                        <select
                                            value={edit.journeyType}
                                            onChange={event =>
                                                setEdit({
                                                    ...edit,
                                                    journeyType:
                                                        event.target.value
                                                })
                                            }
                                        >
                                            <option>umrah</option>
                                            <option>hajj</option>
                                        </select>

                                    </Field>

                                    {field('price', 'Price (INR)', {
                                        type: 'number',
                                        required: true
                                    })}

                                    {field('duration', 'Duration')}

                                    {field('makkahHotel', 'Makkah hotel')}

                                    {field('madinahHotel', 'Madinah hotel')}

                                    {field('inclusions', 'Inclusions', {
                                        area: true,
                                        wide: true
                                    })}

                                    {field('exclusions', 'Exclusions', {
                                        area: true,
                                        wide: true
                                    })}

                                    {field('itinerary', 'Itinerary', {
                                        area: true,
                                        wide: true
                                    })}

                                    <label className="check">

                                        <input
                                            type="checkbox"
                                            checked={edit.featured}
                                            onChange={event =>
                                                setEdit({
                                                    ...edit,
                                                    featured:
                                                        event.target.checked
                                                })
                                            }
                                        />

                                        Featured package

                                    </label>

                                </>

                            )}

                            {field('body', 'Description / content', {
                                area: true,
                                wide: true,
                                rows: 6
                            })}

                            {field('image', 'Cover image URL', {
                                wide: true
                            })}

                            <Field
                                label="Gallery URLs (one per line)"
                                wide
                            >

                                <textarea
                                    value={(edit.images || []).join('\n')}
                                    onChange={event =>
                                        setEdit({
                                            ...edit,

                                            images:
                                                event.target.value.split('\n')
                                        })
                                    }
                                />

                            </Field>

                            {field('order', 'Display order', {
                                type: 'number'
                            })}

                        </div>

                        <div className="actions">

                            <button
                                type="button"
                                className="secondary"
                                onClick={() => setPreview(edit)}
                            >
                                Preview draft
                            </button>

                            <button
                                className="primary"
                                disabled={busy}
                            >
                                Save draft
                            </button>

                        </div>

                    </form>

                </Modal>

            )}

            {preview && (

                <Modal
                    title="Draft preview"
                    close={() => setPreview(null)}
                    wide
                >

                    <div className="preview">

                        {preview.image && (
                            <img
                                src={preview.image}
                                alt="Cover"
                            />
                        )}

                        <h2>{preview.title}</h2>

                        {kind === 'packages' && (

                            <>
                                <h3>
                                    {INR(preview.price)}
                                    {' · '}
                                    {preview.duration}
                                </h3>

                                <p>
                                    {preview.makkahHotel}
                                    {' / '}
                                    {preview.madinahHotel}
                                </p>

                                <p>{preview.inclusions}</p>

                                <p>{preview.itinerary}</p>
                            </>

                        )}

                        <p>{preview.body}</p>

                    </div>

                </Modal>

            )}

        </section>
    );
}


// ==================== MEDIA MANAGEMENT ====================

function MediaPage({ notify }) {

    const {
        rows,
        loading,
        error,
        load
    } = useRecords('/media', notify);

    const [edit, setEdit] = useState(null);
    const [upload, setUpload] = useState(false);
    const [busy, setBusy] = useState(false);

    async function act(fn, message) {

        setBusy(true);

        try {

            await fn();

            notify(message);

            load();

            return true;

        } catch (error) {

            notify(error.message, true);

            return false;

        } finally {

            setBusy(false);

        }
    }

    const handleUpload = async event => {

        event.preventDefault();

        const formData = new FormData(event.currentTarget);

        const uploaded = await act(
            () => api('/media', 'POST', formData),
            'Image uploaded'
        );

        if (uploaded) {
            setUpload(false);
        }
    };

    const handleEdit = async event => {

        event.preventDefault();

        const updated = await act(

            () => api(
                '/media/' + edit._id,
                'PATCH',
                edit
            ),

            'Image updated'
        );

        if (updated) {
            setEdit(null);
        }
    };

    return (
        <section className="panel">

            <div className="toolbar">

                <span className="muted">
                    {rows.length} images · JPEG, PNG, WebP
                </span>

                <button
                    className="primary push"
                    onClick={() => setUpload(true)}
                >
                    <Plus size={16} />
                    Upload image
                </button>

            </div>

            <Result
                loading={loading}
                error={error}
                empty={!rows.length}
            >

                <div className="mediagrid">

                    {rows.map(media => (

                        <article
                            className="mediacard"
                            key={media._id}
                        >

                            <img
                                src={media.url}
                                alt={media.alt || media.title}
                            />

                            <div>

                                <b>{media.title}</b>

                                <small>
                                    Order: {media.order}
                                </small>

                                <div className="inlineactions">

                                    <button
                                        className="secondary"
                                        onClick={() =>
                                            navigator.clipboard
                                                .writeText(media.url)
                                                .then(() =>
                                                    notify('Image URL copied')
                                                )
                                                .catch(() =>
                                                    notify(
                                                        'Copy unavailable',
                                                        true
                                                    )
                                                )
                                        }
                                    >
                                        Copy URL
                                    </button>

                                    <button
                                        className="secondary"
                                        onClick={() => setEdit(media)}
                                    >
                                        Edit
                                    </button>

                                    <button
                                        className="danger"
                                        disabled={busy}
                                        onClick={() =>
                                            confirm('Delete this image?') &&

                                            act(
                                                () => api(
                                                    '/media/' + media._id,
                                                    'DELETE'
                                                ),
                                                'Image deleted'
                                            )
                                        }
                                    >
                                        Delete
                                    </button>

                                </div>

                            </div>

                        </article>

                    ))}

                </div>

            </Result>

            {upload && (

                <Modal
                    title="Upload image"
                    close={() => setUpload(false)}
                >

                    <form onSubmit={handleUpload}>

                        <Field label="Image">

                            <input
                                name="image"
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                required
                            />

                        </Field>

                        <Field label="Title">
                            <input name="title" />
                        </Field>

                        <Field label="Alternative text">
                            <input name="alt" />
                        </Field>

                        <div className="actions">

                            <button
                                className="primary"
                                disabled={busy}
                            >
                                Upload
                            </button>

                        </div>

                    </form>

                </Modal>

            )}

            {edit && (

                <Modal
                    title="Edit image details"
                    close={() => setEdit(null)}
                >

                    <form onSubmit={handleEdit}>

                        {['title', 'alt', 'order'].map(key => (

                            <Field
                                key={key}
                                label={human(key)}
                            >

                                <input
                                    type={
                                        key === 'order'
                                            ? 'number'
                                            : 'text'
                                    }
                                    value={edit[key] ?? ''}
                                    onChange={event =>
                                        setEdit({
                                            ...edit,
                                            [key]: event.target.value
                                        })
                                    }
                                />

                            </Field>

                        ))}

                        <div className="actions">

                            <button
                                className="primary"
                                disabled={busy}
                            >
                                Save
                            </button>

                        </div>

                    </form>

                </Modal>

            )}

        </section>
    );
}


// ==================== INVOICE MANAGEMENT ====================

function Invoices({
    notify,
    source,
    clearSource
}) {

    const {
        rows,
        loading,
        error,
        load
    } = useRecords('/invoices', notify);

    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState('all');

    const [creating, setCreating] = useState(!!source);

    const [payment, setPayment] = useState(null);

    const [busy, setBusy] = useState(false);

    const shown = rows.filter(invoice =>

        (
            filter === 'all' ||
            filter === invoice.status
        ) &&

        `${invoice.number} ${invoice.customer.name} ${invoice.customer.phone}`
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    const activeInvoices = rows.filter(
        invoice => !invoice.voided
    );

    const totalInvoiced = activeInvoices.reduce(
        (sum, invoice) => sum + invoice.totalPaise,
        0
    );

    const totalPaid = activeInvoices.reduce(
        (sum, invoice) => sum + invoice.paidPaise,
        0
    );

    const outstandingBalance = totalInvoiced - totalPaid;


    // Download invoice PDF

    async function download(invoice) {

        try {

            const blob = await api(
                '/invoices/' + invoice._id + '/pdf'
            );

            const url = URL.createObjectURL(blob);

            const link = document.createElement('a');

            link.href = url;

            link.download = invoice.number + '.pdf';

            link.click();

            setTimeout(() => {

                URL.revokeObjectURL(url);

            }, 1000);

        } catch (error) {

            notify(error.message, true);

        }
    }


    async function act(fn, message) {

        setBusy(true);

        try {

            await fn();

            notify(message);

            load();

            return true;

        } catch (error) {

            notify(error.message, true);

            return false;

        } finally {

            setBusy(false);

        }
    }


    const close = () => {

        setCreating(false);

        clearSource();

    };


    const handlePayment = async event => {

        event.preventDefault();

        const updated = await act(

            () => api(

                '/invoices/' + payment._id + '/payment',

                'PATCH',

                payment.booking
                    ? {
                        amount: payment.amount,
                        date: payment.date,
                        paymentType: payment.paymentType
                    }
                    : {
                        paid: payment.amount
                    }
            ),

            'Payment updated'
        );

        if (updated) {
            setPayment(null);
        }
    };


    return (
        <>

            <div className="billingstats standalone">

                {[
                    ['Total invoiced', totalInvoiced],
                    ['Payments received', totalPaid],
                    ['Outstanding balance', outstandingBalance]
                ].map(([label, amount]) => (

                    <div key={label}>

                        <small>
                            {label} · listed records
                        </small>

                        <strong>
                            {INR(amount / 100)}
                        </strong>

                    </div>

                ))}

            </div>

            <section className="panel">

                <div className="toolbar">

                    <SearchBox
                        value={search}
                        onChange={setSearch}
                    />

                    <select
                        aria-label="Payment status"
                        value={filter}
                        onChange={event =>
                            setFilter(event.target.value)
                        }
                    >

                        {[
                            'all',
                            'unpaid',
                            'partial',
                            'paid',
                            'void'
                        ].map(status => (

                            <option key={status}>
                                {status}
                            </option>

                        ))}

                    </select>

                    <button
                        className="primary push"
                        onClick={() => setCreating(true)}
                    >
                        <Plus size={16} />
                        Create invoice
                    </button>

                </div>

                <Result
                    loading={loading}
                    error={error}
                    empty={!shown.length}
                >

                    <Table
                        head={[
                            'Invoice / Issued',
                            'Customer',
                            'Total',
                            'Balance due',
                            'Status',
                            'Actions'
                        ]}
                    >

                        {shown.map(invoice => (

                            <tr key={invoice._id}>

                                <td>

                                    <b>{invoice.number}</b>

                                    <small>
                                        {invoice.issueDate}
                                    </small>

                                </td>

                                <td>

                                    <b>
                                        {invoice.customer.name}
                                    </b>

                                    <small>
                                        {invoice.customer.phone}
                                    </small>

                                </td>

                                <td>
                                    {INR(invoice.totalPaise / 100)}
                                </td>

                                <td>

                                    {invoice.voided
                                        ? '—'
                                        : INR(
                                            (
                                                invoice.totalPaise -
                                                invoice.paidPaise
                                            ) / 100
                                        )
                                    }

                                </td>

                                <td>
                                    <Badge value={invoice.status} />
                                </td>

                                <td>

                                    <div className="inlineactions">

                                        <button
                                            className="secondary"
                                            onClick={() =>
                                                download(invoice)
                                            }
                                        >
                                            <Download size={15} />
                                            PDF
                                        </button>

                                        {!invoice.voided &&

                                            (
                                                !invoice.booking ||
                                                invoice.paidPaise <
                                                invoice.totalPaise
                                            ) && (

                                                <button
                                                    className="secondary"
                                                    onClick={() =>
                                                        setPayment({
                                                            ...invoice,

                                                            amount:
                                                                invoice.booking
                                                                    ? ''
                                                                    : invoice.paidPaise / 100,

                                                            date: today(),

                                                            paymentType:
                                                                'Bank Transfer'
                                                        })
                                                    }
                                                >
                                                    Payment
                                                </button>

                                            )}

                                        {!invoice.voided &&
                                            !invoice.paidPaise && (

                                                <button
                                                    className="danger"
                                                    disabled={busy}
                                                    onClick={() =>
                                                        confirm(
                                                            'Void this unpaid invoice?'
                                                        ) &&

                                                        act(
                                                            () => api(
                                                                '/invoices/' +
                                                                invoice._id +
                                                                '/void',

                                                                'POST',
                                                                {}
                                                            ),

                                                            'Invoice voided'
                                                        )
                                                    }
                                                >
                                                    Void
                                                </button>

                                            )}

                                    </div>

                                </td>

                            </tr>

                        ))}

                    </Table>

                </Result>

            </section>

            {creating && (

                <BookingInvoiceForm
                    api={api}
                    Modal={Modal}
                    Field={Field}
                    initial={source}
                    close={close}
                    notify={notify}
                    onSaved={() => {

                        close();

                        load();

                    }}
                />

            )}

            {payment && (

                <Modal

                    title={
                        payment.booking
                            ? 'Record new payment'
                            : 'Update payment received'
                    }

                    close={() => setPayment(null)}

                >

                    <form onSubmit={handlePayment}>

                        <p>
                            {payment.number}
                            {' · Total '}
                            {INR(payment.totalPaise / 100)}
                        </p>

                        <Field
                            label={
                                payment.booking
                                    ? 'New payment amount (₹)'
                                    : 'Total amount received to date (₹)'
                            }
                        >

                            <input
                                required
                                type="number"

                                min={
                                    payment.booking
                                        ? 0.01
                                        : 0
                                }

                                max={
                                    (
                                        payment.totalPaise -
                                        (
                                            payment.booking
                                                ? payment.paidPaise
                                                : 0
                                        )
                                    ) / 100
                                }

                                step="0.01"

                                value={payment.amount}

                                onChange={event =>
                                    setPayment({
                                        ...payment,
                                        amount: event.target.value
                                    })
                                }
                            />

                        </Field>

                        {payment.booking && (

                            <>

                                <Field label="Payment date">

                                    <input
                                        required
                                        type="date"
                                        value={payment.date}
                                        onChange={event =>
                                            setPayment({
                                                ...payment,
                                                date: event.target.value
                                            })
                                        }
                                    />

                                </Field>

                                <Field label="Payment type">

                                    <select
                                        value={payment.paymentType}
                                        onChange={event =>
                                            setPayment({
                                                ...payment,
                                                paymentType:
                                                    event.target.value
                                            })
                                        }
                                    >

                                        {paymentTypes.map(type => (

                                            <option key={type}>
                                                {type}
                                            </option>

                                        ))}

                                    </select>

                                </Field>

                            </>

                        )}

                        <div className="actions">

                            <button
                                className="primary"
                                disabled={busy}
                            >
                                Save payment
                            </button>

                        </div>

                    </form>

                </Modal>

            )}

        </>
    );
}


// ==================== ADMIN USERS ====================

function UsersPage({ notify }) {

    const {
        rows,
        loading,
        error,
        load
    } = useRecords('/users', notify);

    const [edit, setEdit] = useState(null);
    const [busy, setBusy] = useState(false);

    const handleSave = async event => {

        event.preventDefault();

        setBusy(true);

        try {

            await api(

                '/users' + (edit._id ? '/' + edit._id : ''),

                edit._id ? 'PUT' : 'POST',

                edit
            );

            notify('Administrator saved');

            setEdit(null);

            load();

        } catch (error) {

            notify(error.message, true);

        } finally {

            setBusy(false);

        }
    };

    return (
        <section className="panel">

            <div className="toolbar">

                <span className="muted">
                    Manage staff permissions
                </span>

                <button
                    className="primary push"
                    onClick={() =>
                        setEdit({
                            name: '',
                            email: '',
                            password: '',
                            role: 'editor',
                            active: true
                        })
                    }
                >
                    <Plus size={16} />
                    Add administrator
                </button>

            </div>

            <Result
                loading={loading}
                error={error}
                empty={!rows.length}
            >

                <Table
                    head={[
                        'Name',
                        'Email',
                        'Role',
                        'Status',
                        'Action'
                    ]}
                >

                    {rows.map(user => (

                        <tr key={user._id}>

                            <td>
                                <b>{user.name}</b>
                            </td>

                            <td>
                                {user.email}
                            </td>

                            <td>
                                <Badge value={user.role} />
                            </td>

                            <td>

                                <Badge
                                    value={
                                        user.active
                                            ? 'active'
                                            : 'disabled'
                                    }
                                />

                            </td>

                            <td>

                                {user.role !== 'owner' && (

                                    <button
                                        className="secondary"
                                        onClick={() =>
                                            setEdit({
                                                ...user,
                                                password: ''
                                            })
                                        }
                                    >
                                        Edit
                                    </button>

                                )}

                            </td>

                        </tr>

                    ))}

                </Table>

            </Result>

            {edit && (

                <Modal
                    title="Administrator details"
                    close={() => setEdit(null)}
                >

                    <form onSubmit={handleSave}>

                        {[
                            'name',
                            'email',
                            'password'
                        ].map(key => (

                            <Field
                                key={key}
                                label={
                                    key === 'password' && edit._id
                                        ? 'New password (optional)'
                                        : human(key)
                                }
                            >

                                <input

                                    required={
                                        key !== 'password' ||
                                        !edit._id
                                    }

                                    minLength={
                                        key === 'password'
                                            ? 12
                                            : undefined
                                    }

                                    type={
                                        key === 'password'
                                            ? 'password'
                                            : key === 'email'
                                                ? 'email'
                                                : 'text'
                                    }

                                    value={edit[key]}

                                    onChange={event =>
                                        setEdit({
                                            ...edit,
                                            [key]: event.target.value
                                        })
                                    }

                                />

                            </Field>

                        ))}

                        <Field label="Role">

                            <select

                                value={edit.role}

                                onChange={event =>
                                    setEdit({
                                        ...edit,
                                        role: event.target.value
                                    })
                                }

                            >

                                <option value="editor">
                                    Editor — website content
                                </option>

                                <option value="agent">
                                    Agent — enquiries
                                </option>

                                <option value="billing">
                                    Billing — invoices
                                </option>

                            </select>

                        </Field>

                        <label className="check">

                            <input
                                type="checkbox"
                                checked={edit.active}
                                onChange={event =>
                                    setEdit({
                                        ...edit,
                                        active: event.target.checked
                                    })
                                }
                            />

                            Account active

                        </label>

                        <div className="actions">

                            <button
                                className="primary"
                                disabled={busy}
                            >
                                Save administrator
                            </button>

                        </div>

                    </form>

                </Modal>

            )}

        </section>
    );
}


// ==================== AUDIT LOG ====================

function AuditPage({ notify }) {

    const {
        rows,
        loading,
        error
    } = useRecords('/audit', notify);

    return (
        <section className="panel">

            <Result
                loading={loading}
                error={error}
                empty={!rows.length}
            >

                <Table
                    head={[
                        'Administrator',
                        'Action',
                        'Resource',
                        'Time'
                    ]}
                >

                    {rows.map(record => (

                        <tr key={record._id}>

                            <td>{record.actor}</td>

                            <td>{record.action}</td>

                            <td>{record.resource}</td>

                            <td>
                                {new Date(
                                    record.createdAt
                                ).toLocaleString('en-IN')}
                            </td>

                        </tr>

                    ))}

                </Table>

            </Result>

        </section>
    );
}


// ==================== MAIN APPLICATION ====================

function App() {

    const [user, setUser] = useState(null);

    const [page, setPage] = useState('dashboard');

    const [mobile, setMobile] = useState(false);

    const [toast, setToast] = useState(null);

    const [source, setSource] = useState(null);

    const [checkingAuth, setCheckingAuth] = useState(true);

    const [authError, setAuthError] = useState('');

    const [loggingOut, setLoggingOut] = useState(false);


    // ==================== RESTORE LOGIN SESSION ====================

    useEffect(() => {

        let active = true;

        const handleSessionExpired = () => {

            clearSession();

            setUser(null);

            setPage('dashboard');

            setSource(null);

            setMobile(false);

            setAuthError('');

            setCheckingAuth(false);

        };

        window.addEventListener(
            'session-expired',
            handleSessionExpired
        );

        const restoreSession = async () => {

            const savedToken = token;

            if (!savedToken) {

                if (active) {
                    setCheckingAuth(false);
                }

                return;
            }

            try {

                // Validate saved JWT with backend
                const userData = await api('/auth/me');

                if (active && token === savedToken) {

                    setUser(userData);

                    setAuthError('');

                }

            } catch (error) {

                // Keep the session on temporary network errors.
                // Invalid tokens are cleared by the API helper.

                if (active && token === savedToken) {

                    setAuthError(error.message);

                }

            } finally {

                if (active) {
                    setCheckingAuth(false);
                }

            }
        };

        restoreSession();

        return () => {

            active = false;

            window.removeEventListener(
                'session-expired',
                handleSessionExpired
            );

        };

    }, []);


    // ==================== TOAST NOTIFICATIONS ====================

    useEffect(() => {

        if (!toast) {
            return;
        }

        const timer = setTimeout(() => {

            setToast(null);

        }, 4500);

        return () => clearTimeout(timer);

    }, [toast]);


    const notify = (message, error = false) => {

        setToast({
            message,
            error
        });

    };


    // ==================== PAGE NAVIGATION ====================

    const go = newPage => {

        setPage(newPage);

        setMobile(false);

        setSource(null);

    };


    // ==================== LOGIN SUCCESS ====================

    const handleLoginSuccess = userData => {

        setUser(userData);

        setPage('dashboard');

        setAuthError('');

        setCheckingAuth(false);

    };


    // ==================== LOGOUT ====================

    const handleLogout = async () => {

        if (loggingOut) {
            return;
        }

        setLoggingOut(true);

        try {

            await api(
                '/auth/logout',
                'POST',
                {}
            );

        } catch (error) {

            console.error(
                'Server logout failed:',
                error.message
            );

        } finally {

            // Remove stored JWT
            clearSession();

            setUser(null);

            setPage('dashboard');

            setSource(null);

            setMobile(false);

            setAuthError('');

            setToast(null);

            setLoggingOut(false);

        }
    };


    // ==================== SESSION LOADING SCREEN ====================

    if (checkingAuth) {

        return (

            <div
                style={{
                    minHeight: '100vh',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: '#f4f7f4'
                }}
            >

                <div
                    style={{
                        textAlign: 'center',
                        padding: '30px'
                    }}
                >

                    <div
                        className="brandmark"
                        style={{
                            margin: '0 auto 20px'
                        }}
                    >
                        ZR
                    </div>

                    <h2
                        style={{
                            color: '#064e3b'
                        }}
                    >
                        ZAAD-E-RAZA
                    </h2>

                    <p
                        style={{
                            color: '#64748b',
                            marginTop: '10px'
                        }}
                    >
                        Verifying your session…
                    </p>

                </div>

            </div>

        );
    }


    // ==================== AUTHENTICATION ERROR ====================

    if (authError) {

        return (

            <div
                style={{
                    minHeight: '100vh',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '20px'
                }}
            >

                <div
                    className="empty"
                    style={{
                        maxWidth: '450px'
                    }}
                >

                    <h2>
                        Unable to verify your session
                    </h2>

                    <p>{authError}</p>

                    <div
                        className="actions"
                        style={{
                            justifyContent: 'center'
                        }}
                    >

                        <button
                            className="primary"
                            onClick={() =>
                                window.location.reload()
                            }
                        >
                            Retry
                        </button>

                        <button
                            className="secondary"
                            onClick={() => {

                                clearSession();

                                setUser(null);

                                setPage('dashboard');

                                setAuthError('');

                                setCheckingAuth(false);

                            }}
                        >
                            Return to login
                        </button>

                    </div>

                </div>

            </div>

        );
    }


    // ==================== LOGIN PROTECTION ====================

    if (!user) {

        return (

            <Login
                onLogin={handleLoginSuccess}
            />

        );
    }


    // ==================== ADMIN PANEL ====================

    return (

        <div className="app">

            {/* SIDEBAR */}

            <aside
                className={
                    'sidebar ' + (mobile ? 'open' : '')
                }
            >

                <div className="brand">

                    <div className="brandmark">
                        ZR
                    </div>

                    <div>

                        <b>ZAAD-E-RAZA</b>

                        <small>
                            ADMIN WORKSPACE
                        </small>

                    </div>

                </div>


                {/* SIDEBAR NAVIGATION */}

                <div className="navscroll">

                    {groups.map(([group, items]) => {

                        const visible = items.filter(item =>

                            (
                                item[3] ||
                                ['owner', 'editor']
                            ).includes(user.role)

                        );

                        return visible.length > 0 && (

                            <div
                                className="navgroup"
                                key={group}
                            >

                                <span>{group}</span>

                                {visible.map(([id, name, Icon]) => (

                                    <button
                                        key={id}

                                        className={
                                            page === id
                                                ? 'active'
                                                : ''
                                        }

                                        onClick={() => go(id)}
                                    >

                                        <Icon size={18} />

                                        {name}

                                        {page === id && (
                                            <span className="navdot" />
                                        )}

                                    </button>

                                ))}

                            </div>

                        );

                    })}

                </div>


                {/* SIDEBAR FOOTER */}

                <div className="sidebarfoot">

                    <a
                        href="https://zaad-e-raza.in"
                        target="_blank"
                        rel="noreferrer"
                    >
                        <ExternalLink size={17} />

                        View website
                    </a>

                    <button
                        onClick={handleLogout}
                        disabled={loggingOut}
                    >

                        <LogOut size={17} />

                        {
                            loggingOut
                                ? 'Signing out…'
                                : 'Sign out'
                        }

                    </button>

                </div>

            </aside>


            {/* MOBILE OVERLAY */}

            {mobile && (

                <div
                    className="mobileshade"
                    onClick={() => setMobile(false)}
                />

            )}


            {/* MAIN CONTENT */}

            <main>

                <div className="topbar">

                    <div className="crumb">

                        <button
                            className="mobilemenu iconbtn"
                            onClick={() => setMobile(!mobile)}
                            aria-label="Menu"
                        >
                            <Menu />
                        </button>

                        <span>Admin</span>

                        <span>/</span>

                        <b>{titles[page]}</b>

                    </div>


                    {/* USER PROFILE */}

                    <div className="profile">

                        <div className="avatar">
                            {initials(user.name)}
                        </div>

                        <div>

                            <b>{user.name}</b>

                            <small>
                                {human(user.role)}
                            </small>

                        </div>

                    </div>

                </div>


                <div className="mainbody">

                    {/* PAGE HEADING */}

                    <div className="pagehead">

                        <div>

                            <span className="eyebrow">
                                ZAAD-E-RAZA / MANAGEMENT
                            </span>

                            <h1>{titles[page]}</h1>

                            <p>

                                {subtitles[page] ||
                                    'Manage and publish your website content.'}

                            </p>

                        </div>

                        <span className="today">

                            <Calendar size={16} />

                            {new Date().toLocaleDateString(
                                'en-IN',
                                {
                                    day: 'numeric',
                                    month: 'short',
                                    year: 'numeric'
                                }
                            )}

                        </span>

                    </div>


                    {/* PAGE RENDERING */}

                    {page === 'dashboard' ? (

                        <Dashboard
                            user={user}
                            go={go}
                            notify={notify}
                        />

                    ) : page === 'enquiries' ? (

                        <Enquiries
                            notify={notify}
                            user={user}
                            onInvoice={query => {

                                setSource(query);

                                setPage('invoices');

                            }}
                        />

                    ) : page === 'invoices' ? (

                        <Invoices
                            notify={notify}
                            source={source}
                            clearSource={() => setSource(null)}
                        />

                    ) : page === 'media' ? (

                        <MediaPage
                            notify={notify}
                        />

                    ) : page === 'users' ? (

                        <UsersPage
                            notify={notify}
                        />

                    ) : page === 'audit' ? (

                        <AuditPage
                            notify={notify}
                        />

                    ) : (

                        <ContentPage
                            key={page}
                            kind={page}
                            notify={notify}
                        />

                    )}


                    {/* FOOTER */}

                    <footer>

                        ZAAD-E-RAZA · Administration

                        <span>
                            Private staff workspace
                        </span>

                    </footer>

                </div>

            </main>


            {/* TOAST NOTIFICATION */}

            {toast && (

                <div
                    role="status"

                    className={
                        'toast ' +
                        (toast.error ? 'bad' : '')
                    }
                >

                    {toast.error
                        ? <X size={18} />
                        : <Check size={18} />
                    }

                    {toast.message}

                    <button
                        className="iconbtn"
                        onClick={() => setToast(null)}
                    >
                        <X size={16} />
                    </button>

                </div>

            )}

        </div>

    );
}


// ==================== RENDER APPLICATION ====================

createRoot(
    document.getElementById('root')
).render(<App />);