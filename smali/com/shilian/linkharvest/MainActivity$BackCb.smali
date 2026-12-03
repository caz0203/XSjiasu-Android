.class public Lcom/shilian/linkharvest/MainActivity$BackCb;
.super Ljava/lang/Object;
.implements Landroid/webkit/ValueCallback;

.field final synthetic outer:Lcom/shilian/linkharvest/MainActivity;

.method public constructor <init>(Lcom/shilian/linkharvest/MainActivity;)V
    .locals 0
    invoke-direct {p0}, Ljava/lang/Object;-><init>()V
    iput-object p1, p0, Lcom/shilian/linkharvest/MainActivity$BackCb;->outer:Lcom/shilian/linkharvest/MainActivity;
    return-void
.end method

.method public onReceiveValue(Ljava/lang/Object;)V
    .locals 3
    if-eqz p1, :cond_fin
    invoke-virtual {p1}, Ljava/lang/Object;->toString()Ljava/lang/String;
    move-result-object v0
    const-string v1, "1"
    invoke-virtual {v0, v1}, Ljava/lang/String;->contains(Ljava/lang/CharSequence;)Z
    move-result v0
    if-eqz v0, :cond_fin
    return-void
    :cond_fin
    iget-object v0, p0, Lcom/shilian/linkharvest/MainActivity$BackCb;->outer:Lcom/shilian/linkharvest/MainActivity;
    invoke-virtual {v0}, Lcom/shilian/linkharvest/MainActivity;->finish()V
    return-void
.end method
