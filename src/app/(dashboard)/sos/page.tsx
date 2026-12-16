"use client";

import React, { useState } from "react";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal, MapPin, Clock, ShieldAlert, Phone } from "lucide-react";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { IoPersonOutline } from "react-icons/io5";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useGetAllSOSQuery } from "@/redux/services/Slices/sosApiSlice";
import Pagination from "@/components/Pagination";

const STATUS_STYLES: Record<
  string,
  { bg: string; text: string; label: string }
> = {
  active: { bg: "#FFE6E6", text: "#FF4500", label: "Active" },
  acknowledged: { bg: "#FFF4E6", text: "#FFA500", label: "Acknowledged" },
  resolved: { bg: "#CCFFCD", text: "#00B771", label: "Resolved" },
  cancelled: { bg: "#F1F1F1", text: "#6B7280", label: "Cancelled" },
};

const StatusBadge = ({ status }: { status?: string }) => {
  const key = (status || "").toLowerCase();
  const style =
    STATUS_STYLES[key] || {
      bg: "#F1F1F1",
      text: "#6B7280",
      label: status || "N/A",
    };
  return (
    <div
      className="flex items-center mx-auto gap-x-2 py-1 px-3 rounded-full justify-center min-w-[100px]"
      style={{ backgroundColor: style.bg, color: style.text }}
    >
      <span
        className="w-2 h-2 rounded-full"
        style={{ backgroundColor: style.text }}
      ></span>
      <span className="font-semibold capitalize text-xs">{style.label}</span>
    </div>
  );
};

const STATUS_FILTERS: { label: string; value?: string }[] = [
  { label: "All", value: undefined },
  { label: "Active", value: "active" },
  { label: "Acknowledged", value: "acknowledged" },
  { label: "Resolved", value: "resolved" },
  { label: "Cancelled", value: "cancelled" },
];

const formatDateTime = (iso?: string) => {
  if (!iso) return "—";
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleString("en-NG", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
};

const CoordinatePill = ({
  lat,
  lng,
  mapUrl,
}: {
  lat?: number | string;
  lng?: number | string;
  mapUrl?: string;
}) => {
  const hasCoords =
    lat !== undefined && lat !== null && lng !== undefined && lng !== null;

  if (!hasCoords) {
    return <span className="text-gray-400">—</span>;
  }

  const url = mapUrl || `https://www.google.com/maps?q=${lat},${lng}`;

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-x-1 px-2 py-1 rounded-md bg-[#E6F4FF] text-[#1E90FF] hover:bg-[#CFE9FF] transition text-xs font-medium"
      title={`Open ${lat}, ${lng} in Google Maps`}
    >
      <MapPin size={12} />
      <span>
        {Number(lat).toFixed(5)}, {Number(lng).toFixed(5)}
      </span>
    </a>
  );
};

const SOSAlerts = () => {
  const router = useRouter();

  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<string | undefined>(undefined);

  const { data: response, isLoading, isFetching } = useGetAllSOSQuery({
    status,
    page,
    limit: 20,
  });

  // API shape: { result: { data: [...], meta: { page, limit, total } } }
  const alerts = response?.result?.data;
  const total = response?.result?.meta?.total ?? 0;
  const limit = response?.result?.meta?.limit ?? 20;
  const totalPages = Math.ceil(total / limit);
  const loading = isLoading || isFetching;

  const onPageChange = (pageNumber: number) => {
    if (!isLoading && pageNumber !== page) {
      setPage(pageNumber);
    }
  };

  const onStatusChange = (value?: string) => {
    setStatus(value);
    setPage(1);
  };

  return (
    <div className="bg-white rounded-xl p-5">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-x-3">
          <ShieldAlert className="text-[#FF4500]" size={22} />
          <h1 className="text-lg font-semibold text-gray-800">SOS Alerts</h1>
        </div>
        <span className="text-sm text-gray-500">
          {total} alert{total === 1 ? "" : "s"}
        </span>
      </div>

      {/* Status filter */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        {STATUS_FILTERS.map((f) => {
          const active = status === f.value;
          return (
            <button
              key={f.label}
              onClick={() => onStatusChange(f.value)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium border transition ${
                active
                  ? "bg-[#00B771] text-white border-[#00B771]"
                  : "bg-white text-gray-600 border-gray-200 hover:border-gray-300"
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      <ScrollArea className="w-full">
        {loading ? (
          <Table className="min-w-[900px] py-2">
            <TableHeader>
              <TableRow className="text-[10px] lg:text-sm text-center">
                <TableHead className="text-xs font-bold w-1/4 text-left">
                  User
                </TableHead>
                <TableHead className="text-xs font-bold w-1/6 text-center">
                  Role
                </TableHead>
                <TableHead className="text-xs font-bold w-1/6 text-center">
                  Raised at
                </TableHead>
                <TableHead className="text-xs font-bold w-1/6 text-center">
                  Last ping
                </TableHead>
                <TableHead className="text-xs font-bold w-1/6 text-center">
                  Location
                </TableHead>
                <TableHead className="text-xs font-bold w-1/6 text-center">
                  Status
                </TableHead>
                <TableHead className="text-xs font-bold w-1/6 text-center">
                  Action
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[1, 2, 3, 4, 5, 6, 7].map((i) => (
                <TableRow key={i}>
                  {[1, 2, 3, 4, 5, 6, 7].map((j) => (
                    <TableCell key={j}>
                      <Skeleton className="h-4 w-full bg-gray-400" />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <>
            {alerts?.length > 0 ? (
              <ScrollArea>
                <Table className="min-w-[1100px] py-2">
                  <TableHeader>
                    <TableRow className="text-[10px] lg:text-sm text-center">
                      <TableHead className="text-xs font-bold w-1/4 text-left">
                        User
                      </TableHead>
                      <TableHead className="text-xs font-bold w-1/6 text-center">
                        Role
                      </TableHead>
                      <TableHead className="text-xs font-bold w-1/6 text-center">
                        Raised at
                      </TableHead>
                      <TableHead className="text-xs font-bold w-1/6 text-center">
                        Last ping
                      </TableHead>
                      <TableHead className="text-xs font-bold w-1/6 text-center">
                        Location
                      </TableHead>
                      <TableHead className="text-xs font-bold w-1/6 text-center">
                        Status
                      </TableHead>
                      <TableHead className="text-xs font-bold w-1/6 text-center">
                        Action
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {alerts?.map((data: any) => {
                      const role = (data.userRole || "—").toLowerCase();
                      return (
                        <TableRow
                          key={data.id}
                          className="text-xs text-center lg:text-sm"
                        >
                          {/* User — flat fields from the API */}
                          <TableCell className="w-1/4 py-5 text-left">
                            <div className="flex items-center gap-x-3">
                              <Avatar className="h-9 w-9">
                                <AvatarImage src={data.profileImage} />
                                <AvatarFallback>
                                  <IoPersonOutline />
                                </AvatarFallback>
                              </Avatar>
                              <div className="flex flex-col">
                                <span className="font-medium">
                                  {data.fullName || "—"}
                                </span>
                                <small className="font-light">
                                  {data.email || "—"}
                                </small>
                                {data.phone && (
                                  <small className="font-light text-gray-500 inline-flex items-center gap-x-1">
                                    <Phone size={10} />
                                    {data.phone}
                                  </small>
                                )}
                              </div>
                            </div>
                          </TableCell>

                          {/* Role */}
                          <TableCell className="w-1/6 py-5">
                            <span
                              className={`inline-block px-2 py-1 rounded-md text-xs font-medium capitalize ${
                                role === "driver"
                                  ? "bg-[#E6F4FF] text-[#1E90FF]"
                                  : "bg-[#FFF4E6] text-[#FFA500]"
                              }`}
                            >
                              {role}
                            </span>
                          </TableCell>

                          {/* Raised at */}
                          <TableCell className="w-1/6 py-5">
                            <span className="inline-flex items-center gap-x-1 text-xs text-gray-600">
                              <Clock size={12} />
                              {formatDateTime(data.createdAt)}
                            </span>
                          </TableCell>

                          {/* Last ping — lastLocationAt */}
                          <TableCell className="w-1/6 py-5">
                            <div className="flex flex-col items-center gap-y-1">
                              <span className="inline-flex items-center gap-x-1 text-xs text-gray-600">
                                <Clock size={12} />
                                {formatDateTime(data.lastLocationAt)}
                              </span>
                              {data.locationTrail?.length > 0 && (
                                <small className="text-[10px] text-gray-400">
                                  {data.locationTrail.length} pings
                                </small>
                              )}
                            </div>
                          </TableCell>

                          {/* Location */}
                          <TableCell className="w-1/6 py-5">
                            <div className="flex flex-col items-center gap-y-1">
                              <CoordinatePill
                                lat={data.latitude}
                                lng={data.longitude}
                                mapUrl={data.mapUrl}
                              />
                              <small className="text-[10px] text-gray-400">
                                Tap to open map
                              </small>
                            </div>
                          </TableCell>

                          {/* Status */}
                          <TableCell className="w-1/6 py-5">
                            <StatusBadge status={data?.status} />
                          </TableCell>

                          {/* Action */}
                          <TableCell className="py-5 text-center w-[100px]">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  className="h-8 w-8 p-0"
                                >
                                  <span className="sr-only">Open menu</span>
                                  <MoreHorizontal />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent
                                align="center"
                                className="cursor-pointer"
                              >
                                <DropdownMenuItem
                                  onClick={() =>
                                    router.push(`/sos/${data?.id}`)
                                  }
                                  className="w-full text-center cursor-pointer"
                                >
                                  View details
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
                <ScrollBar orientation="horizontal" />
              </ScrollArea>
            ) : (
              <div className="flex items-center w-full h-[357px] flex-col justify-center">
                <Image
                  src={"/nodata.svg"}
                  alt=""
                  width={200}
                  height={200}
                  className="object-cover me-5"
                />
                <h1 className="mt-8 text-lg text-center font-semibold">
                  No Data
                </h1>
              </div>
            )}
          </>
        )}
        <ScrollBar orientation="horizontal" />
      </ScrollArea>

      {totalPages > 1 && (
        <div className="pt-10">
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            onPageChange={onPageChange}
          />
        </div>
      )}
    </div>
  );
};

export default SOSAlerts;