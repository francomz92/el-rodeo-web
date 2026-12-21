import { useEffect, useRef, useState } from "react";
import { CalendarClock, CalendarPlus } from "lucide-react";

import FullCalendar, { useCalendarController } from "@fullcalendar/react";
import themePlugin from "@fullcalendar/react/themes/forma";
import dayGridPlugin from "@fullcalendar/react/daygrid";
import multiMonthPlugin from "@fullcalendar/react/multimonth";
import timeGridPlugin from "@fullcalendar/react/timegrid";
import listPlugin from "@fullcalendar/react/list";
import esLocale from "@fullcalendar/react/locales/es";

import "@fullcalendar/react/skeleton.css"; // ALWAYS NEED SKELETON
import "@fullcalendar/react/themes/forma/theme.css"; // YOUR THEME
import "@fullcalendar/react/themes/forma/palettes/green.css"; // YOUR THEME'S PALETTE

import "@assets/styles/calendar.css";
import { DateTimePicker, PlanGateEmptyState, WaveSpinner } from "@components/index";
import { Badge } from "@components/ui/badge";
import { Button } from "@components/ui/button";
import { capitalize } from "@shared/utils/strings.utils";
import { DEFAULT_TIME_ZONE, formatTime, toYmdString } from "@shared/utils/dates.utils";
import type { ErrorResponseType } from "@shared/schemas/output/responses.schemas";
import { selectPlanRequiredError } from "@shared/utils/errors.utils";
import { useProfile } from "@auth/hooks/profile";
import { useUserList } from "@auth/hooks/user";
import { useAnimalScheduleEventList } from "@cattle/hooks/animalScheduleEvent";

import { COLOR_EVENT_TYPE } from "./constants";
import type { EventDataInput, EventFilters, EventTypeColorOptions, ExtendedEventProps } from "./types";
import CalendarFilters from "./components/calendarFilters";
import { EventModal } from "./components";
import useThemeSchema from "../../../../layers/hooks/useThemeSchema.hook";

const Calendar: React.FC = () => {
    const { isDark } = useThemeSchema();
    const { userTenant } = useProfile();
    const controller = useCalendarController();
    const { animalScheduleEventList: events, isPending, error, setQueryParams, queryParams } = useAnimalScheduleEventList();
    const { usersList, usersListIsPending } = useUserList();
    const [showModal, setShowModal] = useState<boolean>(false);
    const [selectedDate, setSelectedDate] = useState<Date>(new Date());
    const [selectedEvents, setSelectedEvents] = useState<ExtendedEventProps[]>([]);
    /** Tooltip node owned by each mounted event element; removed on unmount. */
    const eventTooltips = useRef(new Map<HTMLElement, HTMLDivElement>());

    useEffect(() => {
        if (!selectedDate) return;
        controller.gotoDate(selectedDate);
    }, [selectedDate]);

    useEffect(() => {
        if (!controller.getDate() && !controller.view?.currentStart) return;
        setSelectedDate(controller.getDate()!);
    }, [controller.view?.currentStart ? toYmdString(controller.view.currentStart) : ""])

    const calendarError = error as ErrorResponseType | null;
    const calendarGateError = selectPlanRequiredError(calendarError);
    const calendarErrorMessage =
        calendarError?.success === false && calendarError?.error?.message
            ? calendarError.error.message
            : "No se pudieron cargar los eventos del calendario.";

    const eventsData: EventDataInput[] = events?.map((event) => ({
        id: event.id,
        title: event.title,
        start: event.start,
        end: event.end,
        extendedProps: { ...event, style: COLOR_EVENT_TYPE[event.type as EventTypeColorOptions] ?? COLOR_EVENT_TYPE.default },
        date: event.start,
    })) ?? []

    const handleModalDetails = (show: boolean, date: Date, events: ExtendedEventProps[]) => {
        setSelectedEvents(events);
        setSelectedDate(new Date(date.getFullYear(), date.getMonth(), date.getDate(), date.getHours(), date.getMinutes()));
        setShowModal(show);
    };

    const onCloseModal = () => {
        // setSelectedDate(controller.getDate()!);
        setSelectedEvents([]);
        setShowModal(false);
    };
    // console.log("eventsData: ", eventsData)

    return (
        <section className={`relative flex flex-col gap-2 justify-center w-full h-full px-4 ${showModal ? "items-start" : "items-center"}`}>
            {(isPending || usersListIsPending) && <WaveSpinner />}
            <div className="lg:w-8/10 w-full">
                <CalendarFilters
                    onFiltersChange={setQueryParams}
                    filters={queryParams as Partial<EventFilters>}
                    usersList={usersList?.items || []}
                />
            </div>
            <div className="flex flex-col gap-8 lg:flex-row lg:gap-2 lg:justify-center lg:items-center w-full">
                {calendarError && (
                    calendarGateError ? (
                        <div className="lg:w-8/10 w-full">
                            <PlanGateEmptyState
                                error={calendarGateError}
                                featureName="Calendario"
                                featureKey="calendar.read"
                                plan={userTenant?.plan}
                            />
                        </div>
                    ) : (
                        <div className="lg:w-8/10 w-full rounded-xl border border-border bg-card p-6 text-center">
                            <p className="font-medium text-foreground">{calendarErrorMessage}</p>
                            <p className="mt-2 text-sm text-muted-foreground">
                                Verifique que su sesión tenga un tenant asignado e intente nuevamente.
                            </p>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="mt-4"
                                onClick={() => setQueryParams({ ...queryParams })}
                            >
                                Reintentar
                            </Button>
                        </div>
                    )
                )}
                {!calendarError && (
                <FullCalendar
                    toolbarElements={{
                        datePicker: () => {
                            return (
                                <DateTimePicker
                                    value={selectedDate}
                                    onChange={setSelectedDate}
                                    disableTime={true}
                                    className="border! border-border! p-2 text-sm rounded-lg! text-primary! bg-background! hover:cursor-pointer hover:bg-accent! active:bg-accent!"
                                />
                            );
                        },
                    }}
                    datesSet={(info) => {setQueryParams({ start: info?.startStr, end: info?.endStr })}}
                    events={eventsData}
                    controller={controller}
                    plugins={[themePlugin, dayGridPlugin, timeGridPlugin, listPlugin, multiMonthPlugin]}
                    headerToolbar={{
                        left: "today,prev,next datePicker",
                        // center: "title",
                        right: "timeGridWeek,dayGridMonth,multiMonthYear",
                    }}
                    initialView="timeGridWeek"
                    locale={esLocale}
                    timeZone={DEFAULT_TIME_ZONE}
                    todayText="Hoy"
                    listText="Día"
                    height="75vh"
                    className="lg:w-8/10 w-full"
                    colorScheme={isDark ? "dark" : "light"}
                    headerToolbarClass="border-none! px-0! py-6! bg-transparent!"
                    viewClass="border border-border rounded-xl!"
                    buttonGroupClass="border! rounded-md! text-foreground! bg-background! border-border!"
                    buttonClass={(info) => {
                        let baseClases = "border-none! rounded-none! h-9 text-foreground! ";
                        if (!info.isSelected) {
                            return baseClases;
                        }
                        return baseClases + COLOR_EVENT_TYPE.default.bgColorMuted;
                    }}
                    dayCellTopClass={(info) => {
                        const toDayStyle =
                            toYmdString(info.date) === toYmdString(new Date())
                                ? " shadow-[inset_0_4px_0_0_var(--chart-1)]!"
                                : "";
                        return "relative!" + toDayStyle;
                    }}
                    dayCellTopContent={(info) => {
                        return (
                            <div className="text-foreground!">
                                <span>{info.date.getDate()}</span>
                                {info.date.getMonth() === info.view.currentStart.getMonth() && (
                                    <CalendarPlus
                                        size={16}
                                        className="absolute top-2 right-2 hover:cursor-pointer hover:scale-110 active:scale-90 scale-0 group-hover:scale-100 delay-100 transition-transform"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleModalDetails(true, info.date, []);
                                        }}
                                    />
                                )}
                            </div>
                        );
                    }}
                    dayCellTopInnerClass="bg-transparent! text-foreground!"
                    dayCellClass="group"
                    eventDisplay="block"
                    eventClass={(info) => {
                        const event = info.event as unknown as EventDataInput;
                        let borderColor = event?.extendedProps?.style?.beforeEventStyle ?? COLOR_EVENT_TYPE.default.bgColor;
                        return `hover:cursor-pointer px-2 wrap-break-word! ${borderColor}`;
                    }}
                    eventInnerClass="text-foreground!"
                    eventTimeClass="text-foreground!"
                    eventContent={(info) => {
                        return (
                            <div className="flex! flex-col!">
                                <span className="text-[10px]">
                                    {info.event.start ? formatTime(info.event.start) : "—"}-
                                    {info.event.end ? formatTime(info.event.end) : "—"}
                                </span>
                                <span className="text-sm font-normal">{info.event.title}</span>
                            </div>
                        );
                    }}
                    eventDidMount={(info) => {
                        const description = info.event.extendedProps.description?.trim();
                        if (!description) return;
                        eventTooltips.current.get(info.el)?.remove();
                        const tooltip = document.createElement("div");
                        tooltip.textContent = description;
                        tooltip.className = "fc-custom-tooltip";
                        document.body.appendChild(tooltip);
                        eventTooltips.current.set(info.el, tooltip);
                        info.el.addEventListener("mouseenter", () => {
                            const rect = info.el.getBoundingClientRect();
                            tooltip.style.left = `${rect.right}px`;
                            tooltip.style.top = `${rect.top + rect.height / 2}px`;
                            tooltip.style.opacity = "1";
                        });
                        info.el.addEventListener("mouseleave", () => {
                            tooltip.style.opacity = "0";
                        });
                    }}
                    eventWillUnmount={(info) => {
                        const tooltip = eventTooltips.current.get(info.el);
                        tooltip?.remove();
                        eventTooltips.current.delete(info.el);
                    }}
                    eventClick={(info) => {
                        info.jsEvent.stopPropagation()
                        const filteredEvents = eventsData?.filter((e) => {
                            return new Date(e.extendedProps.start).toISOString() === info.event.start?.toISOString();
                        });
                        const currentEvents =
                            filteredEvents?.map((event) => {
                                if (event.id === info.event.extendedProps.id) {
                                    return { ...event.extendedProps, selected: true };
                                }
                                return event.extendedProps;
                            }) || [];
                        handleModalDetails(true, new Date(info.event.startStr), currentEvents);
                    }}
                    blockEventClass={(info) => {
                        const event = info.event as unknown as EventDataInput;
                        return event.extendedProps.style?.bgColorMuted ?? COLOR_EVENT_TYPE.default.bgColorMuted;
                    }}
                    views={{
                        timeGridWeek: {
                            dayHeaderFormat: { weekday: "long", day: "2-digit" },
                            dayHeaderAlign: "center",
                            dayHeaderInnerClass: "text-wrap text-center",
                            dayHeaderClass: (info) => {
                                const firstEventOfDay = eventsData.find((event) => {
                                    return new Date(event.start).toLocaleDateString() === info.date.toLocaleDateString();
                                });
                                const daysHeaderStyle = firstEventOfDay?.extendedProps?.style?.daysHeaderStyle ?? "";
                                return `border-none! ${daysHeaderStyle}`;
                            },
                            dayHeaderContent(info) {
                                const toDayStyle = info.date.toDateString() === new Date().toDateString() ? " font-black" : ""
                                return (
                                    <div className={"flex flex-col gap-1 text-primary" + toDayStyle} >
                                        <span className="text-sm">{capitalize(info.weekdayText)}</span>
                                        <span className="text-md">{info.dayNumberText}</span>
                                    </div>
                                );
                            },
                            blockEventClass: (info) => {
                                const event = info.event as unknown as EventDataInput;
                                return `rounded-xl! ${event.extendedProps.style?.bgColorMuted ?? COLOR_EVENT_TYPE.default.bgColorMuted}`;
                            },
                            slotHeaderInnerClass: "h-8",
                            allDaySlot: false,
                            slotHeaderAlign: "center",
                            slotMinTime: "6:00",
                            slotMaxTime: "20:00",
                            slotHeaderContent(info) {
                                return info.text + ":00";
                            },
                            eventInnerClass: "flex! items-center! justify-center!",
                            eventTimeFormat: {
                                hour: "2-digit",
                                minute: "2-digit",
                            },
                            eventContent: (info) => {
                                return (
                                    <div className="w-full flex! flex-col! text-start text-xs font-normal px-2">
                                        <span className="relative text-sm">
                                            <CalendarClock size={12} className="absolute inset-0 -left-4" />
                                            {info.event.title}
                                        </span>
                                        <Badge variant="outline" className="text-[10px] rounded-md bg-background/40 p-2 text-muted-foreground!">
                                            {info.event.extendedProps.pending ? "Pendiente" : "Completado"}
                                        </Badge>
                                    </div>
                                );
                            },
                            dayLaneDidMount: (info) => {
                                info.el.onclick = () => {
                                    handleModalDetails(true, info.date, []);
                                };
                            },
                            eventClick: (info) => {
                                info.jsEvent.stopPropagation()
                                const filteredEvent = eventsData?.find((ev) => {
                                    return new Date(ev.extendedProps.start).toISOString() === info.event.start?.toISOString();
                                });
                                const currentEvents = [{ ...(filteredEvent?.extendedProps as ExtendedEventProps), selected: true }];
                                handleModalDetails(true, new Date(info.event.startStr), currentEvents);
                            },
                        },
                        dayGridMonth: {
                            dayHeaderAlign: "center",
                            dayHeaderClass: "border-none!",
                            dayHeaderContent(info) {
                                return capitalize(info.weekdayText)
                            },
                            eventTimeFormat: { hour: "2-digit", minute: "2-digit" },
                            dayMaxEvents: 1,
                        },
                        multiMonthYear: {
                            dayCellTopContent: (info) => {
                                return (
                                    <div className="text-foreground!">
                                        <span>{info.date.getDate()}</span>
                                        {!info.isDisabled && (
                                            <CalendarPlus
                                                size={10}
                                                className="absolute top-1.25 right-1 hover:cursor-pointer hover:scale-110 active:scale-90 scale-0 group-hover:scale-100 delay-100 transition-transform"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleModalDetails(true, info.date, []);
                                                }}
                                            />
                                        )}
                                    </div>
                                );
                            },
                            singleMonthTitleFormat: (info) => {
                                const month = new Date(info.start.year, info.start.month).toLocaleString("es-AR", { month: "long" });
                                return capitalize(month)
                            },
                        },
                    }}
                />
                )}
                <EventModal
                    show={showModal}
                    date={selectedDate}
                    changeDate={(date) => setSelectedDate(date)}
                    events={selectedEvents}
                    onClose={onCloseModal}
                    usersList={usersList?.items || []}
                />
            </div>
        </section>
    );
};
export default Calendar;
