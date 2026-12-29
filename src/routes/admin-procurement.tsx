
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Wheat } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/admin-procurement")({
  component: AdminProcurementPage,
});

function AdminProcurementPage() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [bookingSearch, setBookingSearch] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [adminQueuePosition, setAdminQueuePosition] = useState(5);
const [adminFarmersAhead, setAdminFarmersAhead] = useState(4);
const [adminWaitTime, setAdminWaitTime] = useState("2 hours");

  const loadBookings = async () => {
    setLoading(true);

    const { data, error } = await supabase
      .from("procurement_bookings")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error loading bookings:", error);
      setMessage("Failed to load farmer bookings.");
    } else {
      setBookings(data || []);
      setMessage("");
    }

    setLoading(false);
  };

  useEffect(() => {
    loadBookings();
  }, []);
  useEffect(() => {
  const loadAdminQueue = async () => {
    const { data, error } = await supabase
      .from("procurement_queue")
      .select("*")
      .eq("id", 1)
      .single();

    if (error) {
      console.error("Error loading admin queue:", error);
      return;
    }

    setAdminQueuePosition(data.queue_position);
    setAdminFarmersAhead(data.farmers_ahead);
    setAdminWaitTime(data.estimated_wait_time);
  };

  loadAdminQueue();
}, []);

  const updateStatus = async (
    bookingId: string,
    newStatus: string
  ) => {
    const { error } = await supabase
      .from("procurement_bookings")
      .update({ status: newStatus })
      .eq("booking_id", bookingId);

    if (error) {
      console.error("Status update error:", error);
      setMessage("Failed to update booking status.");
      return;
    }

    setBookings((prev) =>
      prev.map((booking) =>
        booking.booking_id === bookingId
          ? { ...booking, status: newStatus }
          : booking
      )
    );

    setMessage(
      `Booking ${bookingId} updated to ${newStatus}.`
    );
  };
  const updateBookingQueue = async (
  bookingId: string,
  queuePosition: number,
  farmersAhead: number,
  waitTime: string
) => {
  const { error } = await supabase
    .from("procurement_bookings")
    .update({
      queue_position: queuePosition,
      farmers_ahead: farmersAhead,
      estimated_wait_time: waitTime,
    })
    .eq("booking_id", bookingId);

  if (error) {
    console.error("Queue update error:", error);
    setMessage("Failed to update booking queue.");
    return;
  }

  setBookings((prev) =>
    prev.map((booking) =>
      booking.booking_id === bookingId
        ? {
            ...booking,
            queue_position: queuePosition,
            farmers_ahead: farmersAhead,
            estimated_wait_time: waitTime,
          }
        : booking
    )
  );

  setMessage(`Queue updated for ${bookingId}.`);
};

  const filteredBookings = bookings.filter((booking) =>
    `${booking.booking_id} ${booking.crop} ${booking.centre}`
      .toLowerCase()
      .includes(bookingSearch.toLowerCase())
  );

  return (
    <div className="container mx-auto space-y-6 p-4">
      <PageHeader
  icon={Wheat}
  eyebrow="OFFICIAL PORTAL"
  title="Farmer Procurement Management"
  description="View and manage all farmer procurement bookings."
/>
<Card>
  <CardHeader>
    <CardTitle>Procurement Queue Management</CardTitle>
    <CardDescription>
      Update farmer queue information.
    </CardDescription>
  </CardHeader>

  <CardContent className="space-y-4">
    <div>
      <label className="mb-2 block text-sm font-medium">
        Queue Position
      </label>
      <Input
        type="number"
        min="1"
        value={adminQueuePosition}
        onChange={(event) =>
          setAdminQueuePosition(
            Math.max(1, Number(event.target.value) || 1)
          )
        }
      />
    </div>

    <div>
      <label className="mb-2 block text-sm font-medium">
        Farmers Ahead
      </label>
      <Input
        type="number"
        min="0"
        value={adminFarmersAhead}
        onChange={(event) =>
          setAdminFarmersAhead(
            Math.max(0, Number(event.target.value) || 0)
          )
        }
      />
    </div>

    <div>
      <label className="mb-2 block text-sm font-medium">
        Estimated Waiting Time
      </label>
      <Input
        value={adminWaitTime}
        onChange={(event) =>
          setAdminWaitTime(event.target.value)
        }
      />
    </div>

    <Button
      onClick={async () => {
        const { error } = await supabase
          .from("procurement_queue")
          .update({
            queue_position: Number(adminQueuePosition),
            farmers_ahead: Number(adminFarmersAhead),
            estimated_wait_time: adminWaitTime,
            updated_at: new Date().toISOString(),
          })
          .eq("id", 1);

        if (error) {
          console.error("Queue update error:", error);
          setMessage("Failed to update queue information.");
        } else {
          setMessage("Queue information saved successfully.");
        }
      }}
    >
      Save Queue Information
    </Button>
  </CardContent>
</Card>

      <Card>
        <CardHeader>
          <CardTitle>All Farmer Bookings</CardTitle>
          <CardDescription>
            Manage farmer submissions and procurement status.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Input
              placeholder="Search by Booking ID, crop or centre..."
              value={bookingSearch}
              onChange={(event) =>
                setBookingSearch(event.target.value)
              }
              className="flex-1"
            />

            <Button onClick={loadBookings}>
              Refresh Bookings
            </Button>
          </div>

          {message && (
            <p className="text-sm font-medium text-primary">
              {message}
            </p>
          )}

          {loading ? (
            <p>Loading farmer bookings...</p>
          ) : filteredBookings.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No farmer bookings found.
            </p>
          ) : (
            filteredBookings.map((booking) => (
              <div
                key={booking.booking_id}
                className="space-y-3 rounded-lg border p-4"
              >
                <h3 className="font-semibold">
                  Booking ID: {booking.booking_id}
                </h3>

                <div className="grid gap-2 text-sm sm:grid-cols-2">
                  <p>Crop: {booking.crop}</p>
                  <p>Quantity: {booking.quantity} quintals</p>
                  <p>Centre: {booking.centre}</p>
                  <p>Date: {booking.scheduled_date}</p>
                </div>
                <div className="space-y-3 rounded-lg border p-3">
  <h4 className="font-semibold">Individual Queue Assignment</h4>

  <div>
    <label className="mb-2 block text-sm font-medium">
      Queue Position
    </label>
    <Input
      type="number"
      min="1"
      defaultValue={booking.queue_position ?? ""}
      id={`queue-${booking.booking_id}`}
    />
  </div>

  <div>
    <label className="mb-2 block text-sm font-medium">
      Farmers Ahead
    </label>
    <Input
      type="number"
      min="0"
      defaultValue={booking.farmers_ahead ?? ""}
      id={`ahead-${booking.booking_id}`}
    />
  </div>

  <div>
    <label className="mb-2 block text-sm font-medium">
      Estimated Waiting Time
    </label>
    <Input
      defaultValue={booking.estimated_wait_time ?? ""}
      placeholder="e.g. 45 minutes"
      id={`wait-${booking.booking_id}`}
    />
  </div>

  <Button
    onClick={() => {
      const queuePosition = Number(
        (document.getElementById(`queue-${booking.booking_id}`) as HTMLInputElement).value
      );

      const farmersAhead = Number(
        (document.getElementById(`ahead-${booking.booking_id}`) as HTMLInputElement).value
      );

      const waitTime = (
        document.getElementById(`wait-${booking.booking_id}`) as HTMLInputElement
      ).value;

      if (queuePosition < 1 || farmersAhead < 0 || !waitTime.trim()) {
        setMessage("Please enter valid queue details.");
        return;
      }

      updateBookingQueue(
        booking.booking_id,
        queuePosition,
        farmersAhead,
        waitTime
      );
    }}
  >
    Save Individual Queue
  </Button>
</div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Procurement Status
                  </label>

                  <select
                    value={booking.status}
                    onChange={(event) =>
                      updateStatus(
                        booking.booking_id,
                        event.target.value
                      )
                    }
                    className="w-full rounded-lg border bg-background p-3"
                  >
                    <option>Scheduled</option>
                    <option>Waiting</option>
                    <option>Produce Submitted</option>
                    <option>Quality Verified</option>
                    <option>Accepted</option>
                    <option>Rejected</option>
                    <option>Payment Pending</option>
                    <option>Payment Completed</option>
                  </select>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
