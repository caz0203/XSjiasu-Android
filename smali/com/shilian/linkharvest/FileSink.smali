.class public Lcom/shilian/linkharvest/FileSink;
.super Ljava/lang/Object;

# 分片下载的落盘端：
# JS 侧并发发起 Range 请求（走 Net 桥），把拿到的字节以 base64 追加到同一文件的指定偏移。
# 这样避免在主线程做 HTTP，也不需要在 smali 里手写线程池。

.field private p:Ljava/lang/String;

.method public constructor <init>(Ljava/lang/String;)V
    .locals 0
    invoke-direct {p0}, Ljava/lang/Object;-><init>()V
    iput-object p1, p0, Lcom/shilian/linkharvest/FileSink;->p:Ljava/lang/String;
    return-void
.end method

# 准备一个空文件（截断到 size，用于多分片写入）
.method public static prepare(Ljava/lang/String;J)Ljava/lang/String;
    .locals 6
    :try_start
    new-instance v0, Ljava/io/File;
    invoke-direct {v0, p0}, Ljava/io/File;-><init>(Ljava/lang/String;)V
    invoke-virtual {v0}, Ljava/io/File;->getParentFile()Ljava/io/File;
    move-result-object v1
    if-eqz v1, :cond_d1
    invoke-virtual {v1}, Ljava/io/File;->exists()Z
    move-result v2
    if-nez v2, :cond_d1
    invoke-virtual {v1}, Ljava/io/File;->mkdirs()Z
    :cond_d1
    new-instance v1, Ljava/io/RandomAccessFile;
    const-string v2, "rw"
    invoke-direct {v1, v0, v2}, Ljava/io/RandomAccessFile;-><init>(Ljava/io/File;Ljava/lang/String;)V
    const-wide/16 v2, 0x0
    cmp-long v4, p1, v2
    if-lez v4, :cond_len
    invoke-virtual {v1, p1, p2}, Ljava/io/RandomAccessFile;->setLength(J)V
    :cond_len
    invoke-virtual {v1}, Ljava/io/RandomAccessFile;->close()V
    const-string v0, "ok"
    :try_end
    .catch Ljava/lang/Throwable; {:try_start .. :try_end} :catch_e
    return-object v0
    :catch_e
    move-exception v0
    invoke-virtual {v0}, Ljava/lang/Throwable;->toString()Ljava/lang/String;
    move-result-object v0
    return-object v0
.end method

# 在 offset 处写入 base64 数据，返回写入字节数或错误文本
.method public static writeAt(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;
    .locals 8
    :try_start
    invoke-static {p2}, Landroid/util/Base64;->decode(Ljava/lang/String;I)[B
    move-result-object v0
    new-instance v1, Ljava/io/RandomAccessFile;
    new-instance v2, Ljava/io/File;
    invoke-direct {v2, p0}, Ljava/io/File;-><init>(Ljava/lang/String;)V
    const-string v3, "rw"
    invoke-direct {v1, v2, v3}, Ljava/io/RandomAccessFile;-><init>(Ljava/io/File;Ljava/lang/String;)V
    invoke-static {p1}, Ljava/lang/Long;->parseLong(Ljava/lang/String;)J
    move-result-wide v2
    invoke-virtual {v1, v2, v3}, Ljava/io/RandomAccessFile;->seek(J)V
    invoke-virtual {v1, v0}, Ljava/io/RandomAccessFile;->write([B)V
    invoke-virtual {v1}, Ljava/io/RandomAccessFile;->getFilePointer()J
    move-result-wide v2
    invoke-virtual {v1}, Ljava/io/RandomAccessFile;->close()V
    invoke-static {v2, v3}, Ljava/lang/String;->valueOf(J)Ljava/lang/String;
    move-result-object v0
    :try_end
    .catch Ljava/lang/Throwable; {:try_start .. :try_end} :catch_e
    return-object v0
    :catch_e
    move-exception v0
    invoke-virtual {v0}, Ljava/lang/Throwable;->toString()Ljava/lang/String;
    move-result-object v0
    return-object v0
.end method

# 文件大小，不存在返回 -1
.method public static size(Ljava/lang/String;)J
    .locals 3
    :try_start
    new-instance v0, Ljava/io/File;
    invoke-direct {v0, p0}, Ljava/io/File;-><init>(Ljava/lang/String;)V
    invoke-virtual {v0}, Ljava/io/File;->exists()Z
    move-result v1
    if-nez v1, :cond_ok
    const-wide/16 v0, -0x1
    return-wide v0
    :cond_ok
    invoke-virtual {v0}, Ljava/io/File;->length()J
    move-result-wide v0
    :try_end
    .catch Ljava/lang/Throwable; {:try_start .. :try_end} :catch_e
    return-wide v0
    :catch_e
    const-wide/16 v0, -0x1
    return-wide v0
.end method

# 本地路径 -> file:// URI，便于系统打开
.method public static uri(Ljava/lang/String;)Ljava/lang/String;
    .locals 3
    :try_start
    new-instance v0, Ljava/io/File;
    invoke-direct {v0, p0}, Ljava/io/File;-><init>(Ljava/lang/String;)V
    invoke-static {v0}, Landroid/net/Uri;->fromFile(Ljava/io/File;)Landroid/net/Uri;
    move-result-object v0
    invoke-virtual {v0}, Landroid/net/Uri;->toString()Ljava/lang/String;
    move-result-object v0
    :try_end
    .catch Ljava/lang/Throwable; {:try_start .. :try_end} :catch_e
    return-object v0
    :catch_e
    const-string v0, ""
    return-object v0
.end method

# 列出下载目录
.method public static ls(Ljava/lang/String;)Ljava/lang/String;
    .locals 9
    new-instance v0, Lorg/json/JSONArray;
    invoke-direct {v0}, Lorg/json/JSONArray;-><init>()V
    :try_start
    new-instance v1, Ljava/io/File;
    invoke-direct {v1, p0}, Ljava/io/File;-><init>(Ljava/lang/String;)V
    invoke-virtual {v1}, Ljava/io/File;->exists()Z
    move-result v2
    if-nez v2, :cond_ok
    invoke-virtual {v0}, Lorg/json/JSONArray;->toString()Ljava/lang/String;
    move-result-object v0
    return-object v0
    :cond_ok
    invoke-virtual {v1}, Ljava/io/File;->listFiles()[Ljava/io/File;
    move-result-object v1
    if-nez v1, :cond_loop
    invoke-virtual {v0}, Lorg/json/JSONArray;->toString()Ljava/lang/String;
    move-result-object v0
    return-object v0
    :cond_loop
    array-length v2, v1
    const/4 v3, 0x0
    :goto_0
    if-lt v3, v2, :cond_ret
    invoke-virtual {v0}, Lorg/json/JSONArray;->toString()Ljava/lang/String;
    move-result-object v0
    return-object v0
    :cond_ret
    aget-object v4, v1, v3
    :try_start_2
    new-instance v5, Lorg/json/JSONObject;
    invoke-direct {v5}, Lorg/json/JSONObject;-><init>()V
    const-string v6, "name"
    invoke-virtual {v4}, Ljava/io/File;->getName()Ljava/lang/String;
    move-result-object v7
    invoke-virtual {v5, v6, v7}, Lorg/json/JSONObject;->put(Ljava/lang/String;Ljava/lang/Object;)Lorg/json/JSONObject;
    const-string v6, "path"
    invoke-virtual {v4}, Ljava/io/File;->getAbsolutePath()Ljava/lang/String;
    move-result-object v7
    invoke-virtual {v5, v6, v7}, Lorg/json/JSONObject;->put(Ljava/lang/String;Ljava/lang/Object;)Lorg/json/JSONObject;
    const-string v6, "size"
    invoke-virtual {v4}, Ljava/io/File;->length()J
    move-result-wide v7
    invoke-virtual {v5, v6, v7, v8}, Lorg/json/JSONObject;->put(Ljava/lang/String;J)Lorg/json/JSONObject;
    const-string v6, "time"
    invoke-virtual {v4}, Ljava/io/File;->lastModified()J
    move-result-wide v7
    invoke-virtual {v5, v6, v7, v8}, Lorg/json/JSONObject;->put(Ljava/lang/String;J)Lorg/json/JSONObject;
    invoke-virtual {v0, v5}, Lorg/json/JSONArray;->put(Ljava/lang/Object;)Lorg/json/JSONArray;
    :try_end_2
    .catch Ljava/lang/Throwable; {:try_start_2 .. :try_end_2} :catch_e2
    :catch_e2
    add-int/lit8 v3, v3, 0x1
    goto :goto_0
    :try_end
    .catch Ljava/lang/Throwable; {:try_start .. :try_end} :catch_e
    :catch_e
    nop
    invoke-virtual {v0}, Lorg/json/JSONArray;->toString()Ljava/lang/String;
    move-result-object v0
    return-object v0
.end method
