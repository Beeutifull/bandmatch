import { notFound } from "next/navigation";
import { getPublicProfile } from "@/actions/profile";
import { isProfileSaved } from "@/actions/saved";
import { hasReviewed } from "@/actions/reviews";
import { auth } from "@/lib/auth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { AudioPlayer } from "@/components/profile/audio-player";
import { SaveButton } from "@/components/profile/save-button";
import { ReviewForm } from "@/components/profile/review-form";
import { ReportButton } from "@/components/profile/report-button";
import Link from "next/link";

export default async function ProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [user, saved, alreadyReviewed, session] = await Promise.all([
    getPublicProfile(id),
    isProfileSaved(id),
    hasReviewed(id),
    auth(),
  ]);
  if (!user) notFound();

  const isOwnProfile = session?.user?.id === id;

  const profile = user.musicianProfile ?? user.bandProfile;
  if (!profile) notFound();

  const isMusician = !!user.musicianProfile;
  const mp = user.musicianProfile;
  const bp = user.bandProfile;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <Card>
        <CardContent className="flex items-start gap-4 pt-6">
          <Avatar className="h-20 w-20">
            <AvatarImage src={user.image ?? ""} />
            <AvatarFallback className="text-2xl">
              {user.name?.charAt(0).toUpperCase() ?? "?"}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold">{isMusician ? user.name : bp?.name}</h1>
              {user.schoolVerification && (
                <Badge variant="secondary">
                  {user.schoolVerification.school.name}
                </Badge>
              )}
            </div>
            <p className="text-muted-foreground">{profile.city}</p>
            {isMusician && mp && (
              <div className="flex flex-wrap gap-1 mt-2">
                {mp.instruments.map((mi) => (
                  <Badge key={mi.id} variant="outline">
                    {mi.instrument.name}
                    {mi.isPrimary && " \u2605"}
                  </Badge>
                ))}
              </div>
            )}
            <div className="flex flex-wrap gap-1 mt-2">
              {(isMusician ? mp!.genres : bp!.genres).map((g) => (
                <Badge key={g.genreId}>{g.genre.name}</Badge>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {!isOwnProfile && <ReportButton reportedId={user.id} />}
            <SaveButton userId={user.id} initialSaved={saved} />
            <Button asChild>
              <Link href={`/poruke?to=${user.id}`}>Pošalji poruku</Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Bio */}
      <Card>
        <CardHeader><h2 className="text-lg font-semibold">O {isMusician ? "meni" : "bendu"}</h2></CardHeader>
        <CardContent>
          <p className="whitespace-pre-wrap">{profile.bio}</p>
        </CardContent>
      </Card>

      {/* Audio/Video */}
      {user.media.length > 0 && (
        <Card>
          <CardHeader><h2 className="text-lg font-semibold">Snimci</h2></CardHeader>
          <CardContent className="space-y-2">
            {user.media
              .filter((m) => m.type === "AUDIO")
              .map((m) => (
                <AudioPlayer key={m.id} src={m.url} title={m.title ?? undefined} />
              ))}
          </CardContent>
        </Card>
      )}

      {/* Band: What we need */}
      {bp && bp.instrumentNeeds.length > 0 && (
        <Card>
          <CardHeader><h2 className="text-lg font-semibold">Tražimo</h2></CardHeader>
          <CardContent className="space-y-2">
            {bp.instrumentNeeds.map((need) => (
              <div key={need.id} className="flex items-center gap-2">
                <Badge variant={need.urgency === "HIGH" ? "destructive" : "secondary"}>
                  {need.instrument.name}
                </Badge>
                {need.description && <span className="text-sm text-muted-foreground">{need.description}</span>}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Reviews */}
      {user.reviewsReceived.length > 0 && (
        <Card>
          <CardHeader><h2 className="text-lg font-semibold">Recenzije</h2></CardHeader>
          <CardContent className="space-y-4">
            {user.reviewsReceived.map((review) => (
              <div key={review.id} className="border-b pb-3 last:border-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{review.reviewer.name}</span>
                  <span className="text-yellow-500">{"\u2605".repeat(review.rating)}</span>
                </div>
                {review.text && <p className="text-sm mt-1">{review.text}</p>}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Review Form */}
      {!isOwnProfile && !alreadyReviewed && (
        <ReviewForm reviewedId={user.id} />
      )}
    </div>
  );
}
