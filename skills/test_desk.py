import unittest, desk
from unittest.mock import patch
row=dict(id='123',author=dict(screen_name='alice'),text='example')
class Tests(unittest.TestCase):
    def test_clean(self):
        self.assertEqual(desk.ref('https://twitter.com/a/status/123?s=2'),'123')
    def test_host(self):
        with self.assertRaises(ValueError): desk.ref('https://x.com.example/a/status/123')
    def test_thread(self):
        data=desk.extract([row,row,dict(row,id=124,author=dict(screen_name='bob')),dict(row,id=125)],'123')
        self.assertEqual(len(data),2)
    def test_wrong(self):
        with self.assertRaises(ValueError): desk.extract([row],'124')
    def test_missing(self):
        with self.assertRaises(ValueError): desk.extract([dict(row,text='')],'123')
    def test_fallback(self):
        with patch('desk.fetch',side_effect=[TimeoutError(),{'tweet':row}]):
            self.assertEqual(desk.read('123')[0],'single post fallback')
