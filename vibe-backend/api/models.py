from django.db import models
from django.contrib.auth.models import User as DjangoUser
import json


class Profile(models.Model):
    user = models.OneToOneField(DjangoUser, on_delete=models.CASCADE, related_name='profile')
    name = models.CharField(max_length=100)
    bio = models.TextField(default='', blank=True)
    avatar = models.TextField(default='', blank=True)
    cover = models.TextField(default='', blank=True)
    location = models.CharField(max_length=200, default='', blank=True)
    website = models.CharField(max_length=200, default='', blank=True)
    is_verified = models.BooleanField(default=False)
    followers = models.TextField(default='[]')
    following = models.TextField(default='[]')
    points = models.IntegerField(default=0)
    level = models.IntegerField(default=1)
    mood = models.CharField(max_length=10, default='', blank=True)
    achievements = models.TextField(default='[]')
    created_at = models.DateTimeField(auto_now_add=True)

    def get_followers(self):
        return json.loads(self.followers)

    def get_following(self):
        return json.loads(self.following)

    def to_dict(self):
        return {
            'id': self.user.id,
            'username': self.user.username,
            'email': self.user.email,
            'name': self.name,
            'bio': self.bio,
            'avatar': self.avatar,
            'cover': self.cover,
            'location': self.location,
            'website': self.website,
            'isVerified': self.is_verified,
            'followers': self.get_followers(),
            'following': self.get_following(),
            'points': self.points,
            'level': self.level,
            'mood': self.mood,
            'achievements': json.loads(self.achievements),
            'joinedDate': self.created_at.isoformat()
        }

    def __str__(self):
        return self.name


class Post(models.Model):
    user = models.ForeignKey(DjangoUser, on_delete=models.CASCADE, related_name='posts')
    content = models.TextField(max_length=1000)
    image = models.TextField(default='', blank=True)
    mood = models.CharField(max_length=10, default='', blank=True)
    location = models.CharField(max_length=200, default='', blank=True)
    hashtags = models.TextField(default='[]')
    likes = models.TextField(default='[]')
    shares = models.IntegerField(default=0)
    is_pinned = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def get_likes(self):
        return json.loads(self.likes)

    def get_hashtags(self):
        return json.loads(self.hashtags)

    def to_dict(self):
        try:
            profile = self.user.profile
            user_data = profile.to_dict()
        except:
            user_data = {
                'id': self.user.id,
                'username': self.user.username,
                'name': self.user.username
            }

        return {
            'id': self.id,
            'userId': self.user.id,
            'user': user_data,
            'content': self.content,
            'image': self.image,
            'mood': self.mood,
            'location': self.location,
            'hashtags': self.get_hashtags(),
            'likes': self.get_likes(),
            'shares': self.shares,
            'isPinned': self.is_pinned,
            'comments': [c.to_dict() for c in self.comments.all().order_by('-created_at')],
            'createdAt': self.created_at.isoformat()
        }

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.user.username}: {self.content[:50]}"


class Comment(models.Model):
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name='comments')
    user = models.ForeignKey(DjangoUser, on_delete=models.CASCADE)
    content = models.TextField(max_length=500)
    likes = models.TextField(default='[]')
    created_at = models.DateTimeField(auto_now_add=True)

    def to_dict(self):
        try:
            profile = self.user.profile
            user_data = profile.to_dict()
        except:
            user_data = {
                'id': self.user.id,
                'username': self.user.username,
                'name': self.user.username
            }

        return {
            'id': self.id,
            'userId': self.user.id,
            'user': user_data,
            'content': self.content,
            'likes': json.loads(self.likes),
            'createdAt': self.created_at.isoformat()
        }


class Notification(models.Model):
    NOTIFICATION_TYPES = [
        ('like', 'Like'),
        ('comment', 'Comment'),
        ('follow', 'Follow'),
        ('mention', 'Mention'),
    ]

    recipient = models.ForeignKey(DjangoUser, on_delete=models.CASCADE, related_name='notifications')
    sender = models.ForeignKey(DjangoUser, on_delete=models.CASCADE, related_name='sent_notifications')
    notification_type = models.CharField(max_length=20, choices=NOTIFICATION_TYPES)
    post = models.ForeignKey(Post, on_delete=models.CASCADE, null=True, blank=True)
    message = models.CharField(max_length=200)
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def to_dict(self):
        try:
            sender_profile = self.sender.profile
            sender_data = sender_profile.to_dict()
        except:
            sender_data = {'id': self.sender.id, 'username': self.sender.username, 'name': self.sender.username}

        return {
            'id': self.id,
            'recipientId': self.recipient.id,
            'senderId': self.sender.id,
            'sender': sender_data,
            'type': self.notification_type,
            'postId': self.post.id if self.post else None,
            'message': self.message,
            'isRead': self.is_read,
            'createdAt': self.created_at.isoformat()
        }

    class Meta:
        ordering = ['-created_at']